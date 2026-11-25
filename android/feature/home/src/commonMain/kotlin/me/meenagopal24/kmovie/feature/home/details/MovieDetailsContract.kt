package me.meenagopal24.kmovie.feature.home.details

import androidx.compose.runtime.Immutable
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData

/**
 * UI State for Movie Details Screen
 */
@Immutable
data class MovieDetailsUiState(
    val isLoading: Boolean = true,
    val isRefreshing: Boolean = false,
    val details: MovieDetailsData? = null,
    val errorMessage: String? = null,
    val isNetworkError: Boolean = false,
    val isInWatchlist: Boolean = false,
    val isLiked: Boolean = false,
    val likeCount: Int = 0
) {
    val isError: Boolean
        get() = errorMessage != null || isNetworkError
}

/**
 * User interactions and intents for Movie Details
 */
sealed interface MovieDetailsUiEvent {
    data class LoadDetails(val movieId: String) : MovieDetailsUiEvent
    data class RefreshDetails(val movieId: String) : MovieDetailsUiEvent
    data object PlayMovie : MovieDetailsUiEvent
    data object PlayMovieFromStart : MovieDetailsUiEvent
    data object ToggleWatchlist : MovieDetailsUiEvent
    data object ToggleLike : MovieDetailsUiEvent
    data class OnMovieClick(val movieId: String) : MovieDetailsUiEvent
}

/**
 * One-shot side effects for Movie Details
 */
sealed interface MovieDetailsUiEffect {
    data class PlayMedia(val movieId: String) : MovieDetailsUiEffect
    data class PlayMediaFromStart(val movieId: String) : MovieDetailsUiEffect
    data class ShowToast(val message: String) : MovieDetailsUiEffect
    data class NavigateToMovie(val movieId: String) : MovieDetailsUiEffect
}
