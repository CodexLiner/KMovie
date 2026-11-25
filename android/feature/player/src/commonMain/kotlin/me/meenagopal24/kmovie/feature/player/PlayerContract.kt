package me.meenagopal24.kmovie.feature.player

import androidx.compose.runtime.Immutable
import me.meenagopal24.kmovie.domain.movie.models.AdConfigData
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData

enum class AspectRatioMode(val label: String) {
    FIT("Original (Fit)"),
    FILL("Fill Screen"),
    CROP("Zoom / Crop"),
    STRETCH("Stretch")
}

@Immutable
data class EpisodeItem(
    val id: String,
    val number: Int,
    val title: String,
    val duration: String = "",
    val videoUrl: String = "",
    val thumbnailUrl: String? = null,
    val overview: String? = null
)

@Immutable
data class PlayerUiState(
    val movieId: String = "",
    val sessionToken: String = "",
    val title: String = "",
    val videoUrl: String = "",
    val adTagUrl: String? = null,
    val adConfig: AdConfigData? = null,
    val isAdPlaying: Boolean = false,
    val isSeries: Boolean = false,
    val isLoading: Boolean = true,
    val isBuffering: Boolean = false,
    val isPlaying: Boolean = true,
    val isMuted: Boolean = false,
    val isLocked: Boolean = false,
    val showControls: Boolean = true,
    val currentPositionMs: Long = 0L,
    val totalDurationMs: Long = 0L,
    val seekToPositionMs: Long? = null,
    val playbackSpeed: Float = 1.0f,
    val aspectRatioMode: AspectRatioMode = AspectRatioMode.FIT,
    val selectedAudioTrack: String = "",
    val selectedSubtitleTrack: String = "",
    val availableAudioTracks: List<String> = emptyList(),
    val availableSubtitleTracks: List<String> = emptyList(),
    val availableQualities: List<String> = emptyList(),
    val episodes: List<EpisodeItem> = emptyList(),
    val activeEpisodeId: String = "",
    val details: MovieDetailsData? = null,
    val errorMessage: String? = null,
    val isAuthRequired: Boolean = false,
    val activeSheet: PlayerSheet? = null,
    val isPlaybackEnded: Boolean = false,
    val autoPlayCountdownSeconds: Int = 10,
    val isAutoPlayCancelled: Boolean = false
) {
    val hasEpisodes: Boolean
        get() = isSeries || episodes.isNotEmpty()

    val hasSuggestions: Boolean
        get() = details?.similar.orEmpty().any { it.id != movieId }

    val nextEpisode: EpisodeItem?
        get() {
            if (episodes.isEmpty()) return null
            val currentIdx = episodes.indexOfFirst { it.id == activeEpisodeId }
            return if (currentIdx >= 0 && currentIdx + 1 < episodes.size) {
                episodes[currentIdx + 1]
            } else null
        }

    val nextSuggestion: Movie?
        get() = if (nextEpisode == null) {
            details?.similar.orEmpty().firstOrNull { it.id != movieId }
        } else null

    val formattedCurrentTime: String
        get() = formatDuration(currentPositionMs)

    val formattedTotalTime: String
        get() = formatDuration(totalDurationMs)

    val displayTitle: String
        get() = title.ifEmpty { details?.movie?.title.orEmpty() }
}

enum class PlayerSheet {
    EPISODES, SPEED, AUDIO_SUBTITLES, ASPECT_RATIO, SETTINGS
}

sealed interface PlayerUiEvent {
    data object TogglePlayPause : PlayerUiEvent
    data object ToggleMute : PlayerUiEvent
    data object ToggleLock : PlayerUiEvent
    data object ToggleControls : PlayerUiEvent
    data object Rewind15s : PlayerUiEvent
    data object Forward15s : PlayerUiEvent
    data class SeekTo(val positionMs: Long) : PlayerUiEvent
    data class SetPlaybackSpeed(val speed: Float) : PlayerUiEvent
    data class SelectAspectRatio(val mode: AspectRatioMode) : PlayerUiEvent
    data class SelectAudioTrack(val track: String) : PlayerUiEvent
    data class SelectSubtitleTrack(val track: String) : PlayerUiEvent
    data class OnTracksDiscovered(val audioTracks: List<String>, val subtitleTracks: List<String>) :
        PlayerUiEvent

    data class SelectEpisode(val episodeId: String) : PlayerUiEvent
    data class SelectSuggestedMovie(val movieId: String, val title: String) : PlayerUiEvent
    data class OpenSheet(val sheet: PlayerSheet) : PlayerUiEvent
    data object CloseSheet : PlayerUiEvent
    data object OnBackClick : PlayerUiEvent
    data class UpdateProgress(val currentMs: Long, val totalMs: Long) : PlayerUiEvent
    data object OnSeekHandled : PlayerUiEvent
    data class OnBufferingChanged(val isBuffering: Boolean) : PlayerUiEvent
    data class OnAdStateChanged(val isAdPlaying: Boolean) : PlayerUiEvent
    data object OnPlaybackEnded : PlayerUiEvent
    data object PlayNextNow : PlayerUiEvent
    data object CancelAutoPlay : PlayerUiEvent
    data object ReplayVideo : PlayerUiEvent
    data object Retry : PlayerUiEvent
    data object OnSignInClick : PlayerUiEvent
}

sealed interface PlayerUiEffect {
    data object NavigateBack : PlayerUiEffect
    data object NavigateToLogin : PlayerUiEffect
    data class ShowToast(val message: String) : PlayerUiEffect
}

fun formatDuration(durationMs: Long): String {
    val totalSeconds = durationMs / 1000
    val hours = totalSeconds / 3600
    val minutes = (totalSeconds % 3600) / 60
    val seconds = totalSeconds % 60

    return if (hours > 0) {
        "${hours.toString().padStart(2, '0')}:${
            minutes.toString().padStart(2, '0')
        }:${seconds.toString().padStart(2, '0')}"
    } else {
        "${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}"
    }
}
