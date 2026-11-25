package me.meenagopal24.kmovie.feature.player

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.usecase.CreatePlaybackSessionUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.SendPlaybackHeartbeatUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.StopPlaybackSessionUseCase
import me.meenagopal24.kmovie.domain.store.SessionManager
import kotlin.time.Duration.Companion.milliseconds

class PlayerViewModel(
    private val getMovieDetailsUseCase: GetMovieDetailsUseCase,
    private val createPlaybackSessionUseCase: CreatePlaybackSessionUseCase,
    private val sendPlaybackHeartbeatUseCase: SendPlaybackHeartbeatUseCase,
    private val stopPlaybackSessionUseCase: StopPlaybackSessionUseCase,
    private val sessionManager: SessionManager,
    private val globalUiManager: GlobalUiManager
) : ViewModel() {

    private val _uiState = MutableStateFlow(PlayerUiState())
    val uiState: StateFlow<PlayerUiState> = _uiState.asStateFlow()

    private val _uiEffect = Channel<PlayerUiEffect>(Channel.BUFFERED)
    val uiEffect: Flow<PlayerUiEffect> = _uiEffect.receiveAsFlow()

    private var autoHideJob: Job? = null
    private var fetchJob: Job? = null
    private var sessionJob: Job? = null
    private var heartbeatJob: Job? = null
    private var autoPlayJob: Job? = null

    fun initPlayer(
        movieId: String,
        title: String,
        videoUrl: String,
        startPositionMs: Long? = null,
        episodeId: String? = null
    ) {
        autoPlayJob?.cancel()
        viewModelScope.launch {
            val user = sessionManager.getUser()

            val isNewMovie = _uiState.value.movieId.isNotBlank() && _uiState.value.movieId != movieId
            _uiState.update {
                it.copy(
                    isPlaybackEnded = false,
                    isAutoPlayCancelled = false,
                    autoPlayCountdownSeconds = 10,
                    activeEpisodeId = episodeId.orEmpty(),
                    currentPositionMs = if (startPositionMs != null && startPositionMs > 0) startPositionMs else 0L,
                    seekToPositionMs = if (startPositionMs != null && startPositionMs > 0) startPositionMs else null,
                    details = if (isNewMovie) null else it.details,
                    episodes = if (isNewMovie) emptyList() else it.episodes,
                    isSeries = if (isNewMovie) false else it.isSeries,
                    availableAudioTracks = if (isNewMovie) emptyList() else it.availableAudioTracks,
                    availableSubtitleTracks = if (isNewMovie) emptyList() else it.availableSubtitleTracks,
                    availableQualities = if (isNewMovie) emptyList() else it.availableQualities,
                    selectedAudioTrack = if (isNewMovie) "" else it.selectedAudioTrack,
                    selectedSubtitleTrack = if (isNewMovie) "" else it.selectedSubtitleTrack
                )
            }

            if (videoUrl.isNotBlank()) {
                _uiState.update {
                    it.copy(
                        movieId = movieId,
                        title = title,
                        videoUrl = videoUrl,
                        isLoading = false,
                        errorMessage = null,
                        isAuthRequired = false
                    )
                }
                if (movieId.isNotBlank()) {
                    loadMovieDetails(movieId)
                }
            } else if (movieId.isNotBlank()) {
                if (user == null) {
                    _uiState.update {
                        it.copy(
                            movieId = movieId,
                            title = title,
                            isLoading = false,
                            isAuthRequired = true,
                            errorMessage = "Sign in to watch this title."
                        )
                    }
                    loadMovieDetails(movieId)
                } else {
                    _uiState.update {
                        it.copy(
                            movieId = movieId,
                            title = title,
                            videoUrl = "",
                            isLoading = true,
                            errorMessage = null,
                            isAuthRequired = false
                        )
                    }
                    loadMovieDetails(movieId)
                    createPlaybackSession(movieId, episodeId)
                }
            } else {
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = "No video stream specified."
                    )
                }
            }
        }
    }

    private fun createPlaybackSession(movieId: String, episodeId: String? = null) {
        sessionJob?.cancel()
        sessionJob = viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, isAuthRequired = false) }

            createPlaybackSessionUseCase(movieId, episodeId).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update { it.copy(isLoading = true) }
                    }

                    is ResponseResult.Success -> {
                        val session = result.data
                        val resolvedUrl = session.fullStreamUrl(NetworkClientConfig.baseUrl)
                        val startPosMs = session.resumePositionSeconds * 1000L

                        if (resolvedUrl.isNotBlank()) {
                            _uiState.update {
                                val resolvedTitle = session.episodeTitle?.let { ep ->
                                    val baseTitle = session.title.ifEmpty { it.title }
                                    if (baseTitle.isNotBlank()) "$baseTitle — $ep" else ep
                                } ?: session.title.ifEmpty { it.title }

                                it.copy(
                                    isLoading = false,
                                    isBuffering = true,
                                    sessionToken = session.sessionToken,
                                    videoUrl = resolvedUrl,
                                    adTagUrl = session.adTagUrl ?: session.adConfig?.adTagUrl,
                                    adConfig = session.adConfig,
                                    activeEpisodeId = session.episodeId ?: episodeId ?: it.activeEpisodeId,
                                    title = resolvedTitle,
                                    currentPositionMs = if (startPosMs > 0) startPosMs else it.currentPositionMs,
                                    seekToPositionMs = if (startPosMs > 0) startPosMs else null,
                                    errorMessage = null,
                                    isAuthRequired = false
                                )
                            }
                            startHeartbeatLoop(session.sessionToken)
                        } else {
                            _uiState.update {
                                it.copy(
                                    isLoading = false,
                                    errorMessage = "Video stream URL is unavailable."
                                )
                            }
                        }
                    }

                    is ResponseResult.Error -> {
                        val isAuthErr = result.code == 401 || result.code == 403 ||
                                result.message.contains("unauthorized", ignoreCase = true) ||
                                result.message.contains("login", ignoreCase = true) ||
                                result.message.contains("token", ignoreCase = true)

                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isAuthRequired = isAuthErr,
                                errorMessage = if (isAuthErr) "Sign in required to stream this content." else result.message.ifEmpty { "Failed to load video stream" }
                            )
                        }
                    }

                    ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                errorMessage = "Network connection failed. Please check your internet."
                            )
                        }
                    }
                }
            }
        }
    }

    private fun startHeartbeatLoop(sessionToken: String) {
        heartbeatJob?.cancel()
        heartbeatJob = viewModelScope.launch {
            while (isActive) {
                delay(15_000L.milliseconds)
                val currentState = _uiState.value
                if (currentState.isPlaying && !currentState.isBuffering && !currentState.isAdPlaying && sessionToken.isNotBlank()) {
                    val currentPosSeconds = currentState.currentPositionMs / 1000
                    try {
                        sendPlaybackHeartbeatUseCase(
                            PlaybackHeartbeatRequest(
                                sessionToken = sessionToken,
                                currentPositionSeconds = currentPosSeconds,
                                durationDeltaSeconds = 15
                            )
                        ).collect {}
                    } catch (_: Exception) {}
                }
            }
        }
    }

    private fun loadMovieDetails(movieId: String) {
        fetchJob?.cancel()
        fetchJob = viewModelScope.launch {
            getMovieDetailsUseCase(movieId).collect { result ->
                when (result) {
                    is ResponseResult.Success -> {
                        val details = result.data
                        val media = details.media
                        val audioTracks = media?.audioLanguages.orEmpty().map { it.label.ifEmpty { it.code } }
                        val subTracks = media?.subtitleLanguages.orEmpty().map { it.label.ifEmpty { it.code } }
                        val qualities = media?.streamingQualities.orEmpty()

                        val isSeriesContent = details.hasSeasons ||
                            details.movie.contentType.equals("SERIES", ignoreCase = true) ||
                            details.seasons.isNotEmpty()

                        val episodeItems = if (isSeriesContent) {
                            details.seasons.flatMap { season ->
                                season.episodes.map { ep ->
                                    EpisodeItem(
                                        id = ep.id,
                                        number = ep.episodeNumber,
                                        title = "S${season.seasonNumber} E${ep.episodeNumber} • ${ep.title}",
                                        duration = ep.runtimeMinutes?.let { "${it}m" } ?: "",
                                        videoUrl = "",
                                        thumbnailUrl = ep.fullStillUrl(NetworkClientConfig.baseUrl)
                                            ?: details.fullBackdropUrl(NetworkClientConfig.baseUrl),
                                        overview = ep.overview
                                    )
                                }
                            }
                        } else {
                            emptyList()
                        }

                        val runtimeMs = (details.movie.runtime ?: 0) * 60_000L

                        _uiState.update {
                            it.copy(
                                details = details,
                                title = it.title.ifEmpty { details.movie.title },
                                isSeries = isSeriesContent,
                                totalDurationMs = if (runtimeMs > 0) runtimeMs else it.totalDurationMs.coerceAtLeast(3_600_000L),
                                availableAudioTracks = audioTracks,
                                availableSubtitleTracks = subTracks,
                                availableQualities = qualities,
                                selectedAudioTrack = audioTracks.firstOrNull().orEmpty(),
                                selectedSubtitleTrack = subTracks.firstOrNull().orEmpty(),
                                episodes = episodeItems,
                                activeEpisodeId = it.activeEpisodeId.ifEmpty { episodeItems.firstOrNull()?.id.orEmpty() }
                            )
                        }
                    }
                    else -> {}
                }
            }
        }
    }

    fun onEvent(event: PlayerUiEvent) {
        when (event) {
            PlayerUiEvent.Retry -> {
                val state = _uiState.value
                initPlayer(movieId = state.movieId, title = state.title, videoUrl = state.videoUrl)
            }

            PlayerUiEvent.OnSignInClick -> {
                globalUiManager.showSignInDialog {
                    val movieId = _uiState.value.movieId
                    if (movieId.isNotBlank()) {
                        createPlaybackSession(movieId)
                    }
                }
            }

            PlayerUiEvent.TogglePlayPause -> {
                _uiState.update { it.copy(isPlaying = !it.isPlaying) }
                resetAutoHideTimer()
            }

            PlayerUiEvent.ToggleMute -> {
                _uiState.update { it.copy(isMuted = !it.isMuted) }
                resetAutoHideTimer()
            }

            PlayerUiEvent.ToggleLock -> {
                _uiState.update {
                    val newLocked = !it.isLocked
                    it.copy(
                        isLocked = newLocked,
                        showControls = true,
                        activeSheet = null
                    )
                }
                resetAutoHideTimer()
            }

            PlayerUiEvent.ToggleControls -> {
                if (_uiState.value.activeSheet != null) {
                    _uiState.update { it.copy(activeSheet = null) }
                } else {
                    _uiState.update { it.copy(showControls = !it.showControls) }
                    if (_uiState.value.showControls) {
                        resetAutoHideTimer()
                    }
                }
            }

            PlayerUiEvent.Rewind15s -> {
                _uiState.update {
                    val newPos = (it.currentPositionMs - 15_000L).coerceAtLeast(0L)
                    it.copy(
                        currentPositionMs = newPos,
                        seekToPositionMs = newPos
                    )
                }
                resetAutoHideTimer()
            }

            PlayerUiEvent.Forward15s -> {
                _uiState.update {
                    val maxDuration = if (it.totalDurationMs > 0) it.totalDurationMs else Long.MAX_VALUE
                    val newPos = (it.currentPositionMs + 15_000L).coerceAtMost(maxDuration)
                    it.copy(
                        currentPositionMs = newPos,
                        seekToPositionMs = newPos
                    )
                }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.SeekTo -> {
                _uiState.update {
                    it.copy(
                        currentPositionMs = event.positionMs,
                        seekToPositionMs = event.positionMs
                    )
                }
                resetAutoHideTimer()
            }

            PlayerUiEvent.OnSeekHandled -> {
                _uiState.update { it.copy(seekToPositionMs = null) }
            }

            is PlayerUiEvent.SetPlaybackSpeed -> {
                _uiState.update { it.copy(playbackSpeed = event.speed, activeSheet = null) }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.SelectAspectRatio -> {
                _uiState.update { it.copy(aspectRatioMode = event.mode, activeSheet = null) }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.SelectAudioTrack -> {
                _uiState.update { it.copy(selectedAudioTrack = event.track, activeSheet = null) }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.SelectSubtitleTrack -> {
                _uiState.update { it.copy(selectedSubtitleTrack = event.track, activeSheet = null) }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.OnTracksDiscovered -> {
                _uiState.update { current ->
                    val combinedAudio = if (current.availableAudioTracks.isEmpty()) event.audioTracks else current.availableAudioTracks
                    val combinedSubs = if (current.availableSubtitleTracks.isEmpty()) event.subtitleTracks else current.availableSubtitleTracks
                    current.copy(
                        availableAudioTracks = combinedAudio,
                        availableSubtitleTracks = combinedSubs,
                        selectedAudioTrack = current.selectedAudioTrack.ifEmpty { combinedAudio.firstOrNull().orEmpty() },
                        selectedSubtitleTrack = current.selectedSubtitleTrack.ifEmpty { "Off" }
                    )
                }
            }

            is PlayerUiEvent.SelectEpisode -> {
                autoPlayJob?.cancel()
                stopActiveSession()
                val selected = _uiState.value.episodes.find { it.id == event.episodeId }
                val seriesId = _uiState.value.movieId
                _uiState.update {
                    it.copy(
                        activeEpisodeId = event.episodeId,
                        title = selected?.title ?: it.title,
                        currentPositionMs = 0L,
                        isPlaybackEnded = false,
                        isAutoPlayCancelled = false,
                        isPlaying = true,
                        activeSheet = null
                    )
                }
                if (seriesId.isNotBlank() && event.episodeId.isNotBlank()) {
                    createPlaybackSession(seriesId, event.episodeId)
                }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.SelectSuggestedMovie -> {
                autoPlayJob?.cancel()
                stopActiveSession()
                _uiState.update {
                    it.copy(
                        videoUrl = "",
                        details = null,
                        episodes = emptyList(),
                        isSeries = false,
                        availableAudioTracks = emptyList(),
                        availableSubtitleTracks = emptyList(),
                        availableQualities = emptyList(),
                        selectedAudioTrack = "",
                        selectedSubtitleTrack = "",
                        activeEpisodeId = "",
                        isPlaybackEnded = false,
                        isAutoPlayCancelled = false,
                        isPlaying = true,
                        activeSheet = null
                    )
                }
                initPlayer(
                    movieId = event.movieId,
                    title = event.title,
                    videoUrl = "",
                    startPositionMs = null,
                    episodeId = null
                )
            }

            PlayerUiEvent.OnPlaybackEnded -> {
                if (_uiState.value.isPlaybackEnded) return
                val token = _uiState.value.sessionToken
                val endPosSec = (_uiState.value.totalDurationMs.takeIf { it > 0 } ?: _uiState.value.currentPositionMs) / 1000
                if (token.isNotBlank()) {
                    viewModelScope.launch {
                        try {
                            sendPlaybackHeartbeatUseCase(
                                PlaybackHeartbeatRequest(
                                    sessionToken = token,
                                    currentPositionSeconds = endPosSec,
                                    durationDeltaSeconds = 1
                                )
                            ).collect {}
                        } catch (_: Exception) {}
                        stopActiveSession()
                    }
                }
                _uiState.update {
                    it.copy(
                        isPlaybackEnded = true,
                        isPlaying = false,
                        isAutoPlayCancelled = false,
                        autoPlayCountdownSeconds = 10,
                        activeSheet = null,
                        showControls = false
                    )
                }
                val hasNext = _uiState.value.nextEpisode != null || _uiState.value.nextSuggestion != null
                if (hasNext) {
                    startAutoPlayCountdown()
                }
            }

            PlayerUiEvent.PlayNextNow -> {
                autoPlayJob?.cancel()
                playNextItem()
            }

            PlayerUiEvent.CancelAutoPlay -> {
                autoPlayJob?.cancel()
                _uiState.update { it.copy(isAutoPlayCancelled = true) }
            }

            PlayerUiEvent.ReplayVideo -> {
                autoPlayJob?.cancel()
                _uiState.update {
                    it.copy(
                        isPlaybackEnded = false,
                        isAutoPlayCancelled = false,
                        seekToPositionMs = 0L,
                        currentPositionMs = 0L,
                        isPlaying = true,
                        showControls = true
                    )
                }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.OpenSheet -> {
                autoPlayJob?.cancel()
                _uiState.update {
                    it.copy(
                        activeSheet = event.sheet,
                        isAutoPlayCancelled = if (it.isPlaybackEnded) true else it.isAutoPlayCancelled
                    )
                }
                autoHideJob?.cancel()
            }

            PlayerUiEvent.CloseSheet -> {
                _uiState.update { it.copy(activeSheet = null) }
                resetAutoHideTimer()
            }

            PlayerUiEvent.OnBackClick -> {
                autoPlayJob?.cancel()
                stopActiveSession()
                viewModelScope.launch {
                    _uiEffect.send(PlayerUiEffect.NavigateBack)
                }
            }

            is PlayerUiEvent.UpdateProgress -> {
                _uiState.update {
                    if (!it.isBuffering && !it.isAdPlaying) {
                        if (kotlin.math.abs(it.currentPositionMs - event.currentMs) >= 200L || it.totalDurationMs != event.totalMs) {
                            it.copy(
                                currentPositionMs = event.currentMs,
                                totalDurationMs = event.totalMs
                            )
                        } else it
                    } else {
                        it.copy(totalDurationMs = event.totalMs)
                    }
                }
            }

            is PlayerUiEvent.OnBufferingChanged -> {
                _uiState.update { it.copy(isBuffering = event.isBuffering) }
            }

            is PlayerUiEvent.OnAdStateChanged -> {
                _uiState.update { it.copy(isAdPlaying = event.isAdPlaying) }
            }
        }
    }

    private fun startAutoHideTimer() {
        autoHideJob?.cancel()
        autoHideJob = viewModelScope.launch {
            delay(4000.milliseconds)
            if (_uiState.value.isPlaying && _uiState.value.activeSheet == null) {
                _uiState.update { it.copy(showControls = false) }
            }
        }
    }

    private fun resetAutoHideTimer() {
        autoHideJob?.cancel()
        if (_uiState.value.showControls && _uiState.value.isPlaying && _uiState.value.activeSheet == null) {
            startAutoHideTimer()
        }
    }

    private fun stopActiveSession() {
        val token = _uiState.value.sessionToken
        if (token.isNotBlank()) {
            _uiState.update { it.copy(sessionToken = "") }
            heartbeatJob?.cancel()
            CoroutineScope(Dispatchers.Default + SupervisorJob()).launch {
                try {
                    stopPlaybackSessionUseCase(token).collect()
                } catch (_: Exception) {}
            }
        }
    }

    private fun startAutoPlayCountdown() {
        autoPlayJob?.cancel()
        autoPlayJob = viewModelScope.launch {
            for (sec in 10 downTo 1) {
                _uiState.update { it.copy(autoPlayCountdownSeconds = sec) }
                delay(1000.milliseconds)
                if (_uiState.value.isAutoPlayCancelled || !_uiState.value.isPlaybackEnded) return@launch
            }
            if (!_uiState.value.isAutoPlayCancelled && _uiState.value.isPlaybackEnded) {
                playNextItem()
            }
        }
    }

    private fun playNextItem() {
        val state = _uiState.value
        val nextEp = state.nextEpisode
        if (nextEp != null) {
            onEvent(PlayerUiEvent.SelectEpisode(nextEp.id))
            return
        }
        val nextMovie = state.nextSuggestion
        if (nextMovie != null) {
            onEvent(PlayerUiEvent.SelectSuggestedMovie(nextMovie.id, nextMovie.title))
        }
    }

    override fun onCleared() {
        autoPlayJob?.cancel()
        stopActiveSession()
        super.onCleared()
    }
}
