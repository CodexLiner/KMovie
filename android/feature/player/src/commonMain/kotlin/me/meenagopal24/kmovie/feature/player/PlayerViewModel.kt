package me.meenagopal24.kmovie.feature.player

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.usecase.CreatePlaybackSessionUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.SendPlaybackHeartbeatUseCase
import kotlin.time.Duration.Companion.milliseconds

class PlayerViewModel(
    private val getMovieDetailsUseCase: GetMovieDetailsUseCase,
    private val createPlaybackSessionUseCase: CreatePlaybackSessionUseCase,
    private val sendPlaybackHeartbeatUseCase: SendPlaybackHeartbeatUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(PlayerUiState())
    val uiState: StateFlow<PlayerUiState> = _uiState.asStateFlow()

    private val _uiEffect = Channel<PlayerUiEffect>(Channel.BUFFERED)
    val uiEffect: Flow<PlayerUiEffect> = _uiEffect.receiveAsFlow()

    private var autoHideJob: Job? = null
    private var progressJob: Job? = null
    private var fetchJob: Job? = null
    private var sessionJob: Job? = null
    private var heartbeatJob: Job? = null

    init {
        startAutoHideTimer()
        startProgressSimulation()
    }

    fun initPlayer(movieId: String, title: String, videoUrl: String) {
        _uiState.update {
            it.copy(
                movieId = movieId,
                title = title,
                videoUrl = videoUrl
            )
        }
        if (movieId.isNotBlank()) {
            loadMovieDetails(movieId)
            createPlaybackSession(movieId)
        }
    }

    private fun createPlaybackSession(movieId: String) {
        sessionJob?.cancel()
        sessionJob = viewModelScope.launch {
            createPlaybackSessionUseCase(movieId).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update { it.copy(isLoading = true) }
                    }

                    is ResponseResult.Success -> {
                        val session = result.data
                        val resolvedUrl = session.fullStreamUrl(NetworkClientConfig.baseUrl)
                        val startPosMs = session.resumePositionSeconds * 1000L

                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                sessionToken = session.sessionToken,
                                videoUrl = resolvedUrl,
                                title = session.title.ifEmpty { it.title },
                                currentPositionMs = if (startPosMs > 0) startPosMs else it.currentPositionMs
                            )
                        }

                        // Start 30-second heartbeat loop
                        startHeartbeatLoop(session.sessionToken)
                    }

                    is ResponseResult.Error -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                errorMessage = result.message
                            )
                        }
                    }

                    ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                errorMessage = "Network connection failed"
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
            while (true) {
                delay(30_000L.milliseconds) // Every 30 seconds
                val currentState = _uiState.value
                if (currentState.isPlaying && sessionToken.isNotBlank()) {
                    val currentPosSeconds = currentState.currentPositionMs / 1000
                    sendPlaybackHeartbeatUseCase(
                        PlaybackHeartbeatRequest(
                            sessionToken = sessionToken,
                            currentPositionSeconds = currentPosSeconds,
                            durationDeltaSeconds = 30
                        )
                    ).collect {}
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
                        val subTracks = media?.subtitleLanguages.orEmpty()
                        val qualities = media?.streamingQualities.orEmpty()

                        val isSeriesContent = details.sections.any {
                            it.title.contains("Episode", ignoreCase = true) || it.title.contains("Season", ignoreCase = true)
                        }

                        val episodeItems = if (isSeriesContent) {
                            details.sections
                                .flatMap { it.items }
                                .mapIndexed { index, item ->
                                    EpisodeItem(
                                        id = item.id,
                                        number = index + 1,
                                        title = item.title,
                                        duration = item.formattedRuntime,
                                        videoUrl = ""
                                    )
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
                                activeEpisodeId = episodeItems.firstOrNull()?.id.orEmpty()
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

            PlayerUiEvent.Rewind10s, PlayerUiEvent.Rewind15s -> {
                _uiState.update {
                    val newPos = (it.currentPositionMs - 15_000L).coerceAtLeast(0L)
                    it.copy(currentPositionMs = newPos)
                }
                resetAutoHideTimer()
            }

            PlayerUiEvent.Forward10s, PlayerUiEvent.Forward15s -> {
                _uiState.update {
                    val newPos = (it.currentPositionMs + 15_000L).coerceAtMost(it.totalDurationMs)
                    it.copy(currentPositionMs = newPos)
                }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.SeekTo -> {
                _uiState.update { it.copy(currentPositionMs = event.positionMs) }
                resetAutoHideTimer()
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
                val selected = _uiState.value.episodes.find { it.id == event.episodeId }
                _uiState.update {
                    it.copy(
                        activeEpisodeId = event.episodeId,
                        title = selected?.title ?: it.title,
                        currentPositionMs = 0L,
                        activeSheet = null
                    )
                }
                if (event.episodeId.isNotBlank()) {
                    createPlaybackSession(event.episodeId)
                }
                resetAutoHideTimer()
            }

            is PlayerUiEvent.OpenSheet -> {
                _uiState.update { it.copy(activeSheet = event.sheet) }
                autoHideJob?.cancel()
            }

            PlayerUiEvent.CloseSheet -> {
                _uiState.update { it.copy(activeSheet = null) }
                resetAutoHideTimer()
            }

            PlayerUiEvent.CaptureScreenshot -> {
                viewModelScope.launch {
                    _uiEffect.send(PlayerUiEffect.ShowToast("Screenshot captured"))
                }
            }

            PlayerUiEvent.OnNextEpisode -> {
                val currentIndex = _uiState.value.episodes.indexOfFirst { it.id == _uiState.value.activeEpisodeId }
                if (currentIndex in 0 until _uiState.value.episodes.lastIndex) {
                    val nextEp = _uiState.value.episodes[currentIndex + 1]
                    onEvent(PlayerUiEvent.SelectEpisode(nextEp.id))
                }
            }

            PlayerUiEvent.OnPreviousEpisode -> {
                val currentIndex = _uiState.value.episodes.indexOfFirst { it.id == _uiState.value.activeEpisodeId }
                if (currentIndex > 0) {
                    val prevEp = _uiState.value.episodes[currentIndex - 1]
                    onEvent(PlayerUiEvent.SelectEpisode(prevEp.id))
                }
            }

            PlayerUiEvent.OnBackClick -> {
                viewModelScope.launch {
                    _uiEffect.send(PlayerUiEffect.NavigateBack)
                }
            }

            is PlayerUiEvent.UpdateProgress -> {
                _uiState.update {
                    it.copy(
                        currentPositionMs = event.currentMs,
                        totalDurationMs = event.totalMs
                    )
                }
            }
        }
    }

    private fun startAutoHideTimer() {
        autoHideJob?.cancel()
        autoHideJob = viewModelScope.launch {
            delay(4000)
            if (_uiState.value.isPlaying && _uiState.value.activeSheet == null) {
                _uiState.update { it.copy(showControls = false) }
            }
        }
    }

    private fun resetAutoHideTimer() {
        if (_uiState.value.showControls) {
            startAutoHideTimer()
        }
    }

    private fun startProgressSimulation() {
        progressJob?.cancel()
        progressJob = viewModelScope.launch {
            while (true) {
                delay(1000)
                if (_uiState.value.isPlaying && _uiState.value.totalDurationMs > 0) {
                    _uiState.update {
                        val nextPos = (it.currentPositionMs + 1000L).coerceAtMost(it.totalDurationMs)
                        it.copy(currentPositionMs = nextPos)
                    }
                }
            }
        }
    }
}
