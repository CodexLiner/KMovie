package me.meenagopal24.kmovie.feature.home.feed

import androidx.compose.runtime.Immutable
import me.meenagopal24.kmovie.domain.config.models.AppConfigData
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.HomeSection

/**
 * Represents the UI State for the Home Screen.
 */
@Immutable
data class HomeUiState(
    val isLoading: Boolean = true,
    val isRefreshing: Boolean = false,
    val requiresSignIn: Boolean = false,
    val homeData: HomeData? = null,
    val appConfig: AppConfigData? = null,
    val categories: List<String> = emptyList(),
    val selectedCategory: String = "All",
    val visibleSections: List<HomeSection> = emptyList(),
    val errorMessage: String? = null,
    val isNetworkError: Boolean = false
) {
    val isError: Boolean
        get() = errorMessage != null || isNetworkError
}

/**
 * Represents user interactions and intents from the Home Screen.
 */
sealed interface HomeUiEvent {
    data object LoadFeed : HomeUiEvent
    data object RefreshFeed : HomeUiEvent
    data object SilentRefresh : HomeUiEvent
    data object Retry : HomeUiEvent
    data class OnCategorySelected(val category: String) : HomeUiEvent
    data class OnMovieClick(val movieId: String) : HomeUiEvent
    data class OnCollectionClick(val collectionId: String, val title: String) : HomeUiEvent
    data class OnPlayClick(
        val movieId: String,
        val title: String = "",
        val startPositionMs: Long? = null,
        val episodeId: String? = null
    ) : HomeUiEvent
    data class OnSeeAllClick(val sectionId: String, val title: String) : HomeUiEvent
    data class RemoveFromContinueWatching(val movieId: String) : HomeUiEvent
}

/**
 * Represents one-shot side effects triggered by the ViewModel.
 */
sealed interface HomeUiEffect {
    data class NavigateToMovieDetails(val movieId: String) : HomeUiEffect
    data class NavigateToCollection(val collectionId: String, val title: String) : HomeUiEffect
    data class NavigateToSeeAll(val sectionId: String, val title: String) : HomeUiEffect
    data class NavigateToPlayer(
        val movieId: String,
        val title: String = "",
        val startPositionMs: Long? = null,
        val episodeId: String? = null
    ) : HomeUiEffect
    data class ShowToast(val message: String) : HomeUiEffect
}
