package me.meenagopal24.kmovie.feature.home.feed

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.config.models.AppConfigData
import me.meenagopal24.kmovie.domain.config.usecase.GetAppConfigUseCase
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.HomeSection
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.RemoveFromContinueWatchingUseCase
import me.meenagopal24.kmovie.domain.store.SessionManager

class HomeViewModel(
    private val getHomeFeedUseCase: GetHomeFeedUseCase,
    private val getAppConfigUseCase: GetAppConfigUseCase,
    private val removeFromContinueWatchingUseCase: RemoveFromContinueWatchingUseCase,
    private val sessionManager: SessionManager,
    private val globalUiManager: GlobalUiManager
) : ViewModel() {

    private val _uiState = MutableStateFlow(HomeUiState())
    val uiState: StateFlow<HomeUiState> = _uiState.asStateFlow()

    private val _uiEffect = Channel<HomeUiEffect>(Channel.BUFFERED)
    val uiEffect: Flow<HomeUiEffect> = _uiEffect.receiveAsFlow()

    private var fetchJob: Job? = null
    private var configJob: Job? = null

    init {
        onEvent(HomeUiEvent.LoadFeed)
    }

    fun onEvent(event: HomeUiEvent) {
        when (event) {
            HomeUiEvent.LoadFeed -> {
                loadAppConfig(forceRefresh = false)
                loadHomeFeed(isRefreshing = false)
            }
            HomeUiEvent.RefreshFeed -> {
                loadAppConfig(forceRefresh = true)
                loadHomeFeed(isRefreshing = true)
            }
            HomeUiEvent.SilentRefresh -> {
                loadHomeFeed(isRefreshing = false, silent = true)
            }
            HomeUiEvent.Retry -> {
                loadAppConfig(forceRefresh = false)
                loadHomeFeed(isRefreshing = false)
            }
            is HomeUiEvent.OnCategorySelected -> {
                _uiState.update { state ->
                    state.copy(
                        selectedCategory = event.category,
                        visibleSections = filterSections(state.homeData, event.category)
                    )
                }
            }
            is HomeUiEvent.OnMovieClick -> {
                viewModelScope.launch {
                    _uiEffect.send(HomeUiEffect.NavigateToMovieDetails(event.movieId))
                }
            }
            is HomeUiEvent.OnCollectionClick -> {
                viewModelScope.launch {
                    _uiEffect.send(HomeUiEffect.NavigateToCollection(event.collectionId, event.title))
                }
            }
            is HomeUiEvent.OnPlayClick -> {
                viewModelScope.launch {
                    _uiEffect.send(
                        HomeUiEffect.NavigateToPlayer(
                            movieId = event.movieId,
                            title = event.title,
                            startPositionMs = event.startPositionMs,
                            episodeId = event.episodeId
                        )
                    )
                }
            }
            is HomeUiEvent.OnSeeAllClick -> {
                viewModelScope.launch {
                    _uiEffect.send(HomeUiEffect.NavigateToSeeAll(event.sectionId, event.title))
                }
            }
            is HomeUiEvent.RemoveFromContinueWatching -> {
                _uiState.update { state ->
                    val updatedHomeData = state.homeData?.let { data ->
                        data.copy(
                            sections = data.sections.mapNotNull { section ->
                                if (section.type == "continue_watching" || section.id == "continue_watching") {
                                    val filtered = section.items.filterNot { it.id == event.movieId }
                                    if (filtered.isNotEmpty()) section.copy(items = filtered) else null
                                } else {
                                    section
                                }
                            }
                        )
                    }
                    state.copy(
                        homeData = updatedHomeData,
                        visibleSections = filterSections(updatedHomeData, state.selectedCategory)
                    )
                }
                viewModelScope.launch {
                    removeFromContinueWatchingUseCase(event.movieId).collect { }
                }
            }
        }
    }

    private fun loadAppConfig(forceRefresh: Boolean) {
        configJob?.cancel()
        configJob = viewModelScope.launch {
            getAppConfigUseCase(forceRefresh = forceRefresh).collect { result ->
                if (result is ResponseResult.Success) {
                    val config = result.data
                    _uiState.update { state ->
                        val categories = buildCategories(state.homeData, config)
                        val selected = if (state.selectedCategory in categories) state.selectedCategory else "All"
                        state.copy(
                            appConfig = config,
                            categories = categories,
                            selectedCategory = selected,
                            visibleSections = filterSections(state.homeData, selected)
                        )
                    }
                }
            }
        }
    }

    private fun loadHomeFeed(isRefreshing: Boolean, silent: Boolean = false) {
        fetchJob?.cancel()
        fetchJob = viewModelScope.launch {
            if (isRefreshing) {
                _uiState.update { it.copy(isRefreshing = true) }
            } else if (!silent) {
                _uiState.update { it.copy(isLoading = true, errorMessage = null, isNetworkError = false) }
            }

            getHomeFeedUseCase().collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        if (!isRefreshing && _uiState.value.homeData == null) {
                            _uiState.update { it.copy(isLoading = true, errorMessage = null, isNetworkError = false) }
                        }
                    }

                    is ResponseResult.Success -> {
                        val requiresSignIn = sessionManager.getUser() == null
                        _uiState.update { state ->
                            val categories = buildCategories(result.data, state.appConfig)
                            val selected = if (state.selectedCategory in categories) state.selectedCategory else "All"
                            state.copy(
                                isLoading = false,
                                isRefreshing = false,
                                requiresSignIn = requiresSignIn,
                                homeData = result.data,
                                categories = categories,
                                selectedCategory = selected,
                                visibleSections = filterSections(result.data, selected),
                                errorMessage = null,
                                isNetworkError = false
                            )
                        }
                    }

                    is ResponseResult.Error -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isRefreshing = false,
                                errorMessage = result.message.ifEmpty { "Failed to load home feed" },
                                isNetworkError = false
                            )
                        }
                    }

                    ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isRefreshing = false,
                                errorMessage = "Network connection failed. Please check your internet connection.",
                                isNetworkError = true
                            )
                        }
                    }
                }
            }
        }
    }

    fun promptSignIn(message: String, actionLabel: String) {
        globalUiManager.showSignInPrompt(message, actionLabel) {
            onEvent(HomeUiEvent.SilentRefresh)
        }
    }

    fun dismissSignInPrompt() {
        globalUiManager.dismissToast()
    }

    private fun buildCategories(homeData: HomeData?, config: AppConfigData?): List<String> {
        val rawSections = homeData?.sections.orEmpty().filter { it.items.isNotEmpty() }
        val nonCollectionItems = rawSections
            .filter { it.type != "collection_carousel" && it.id != "collections" }
            .flatMap { it.items }

        val hasMovies = nonCollectionItems.any { !it.contentType.equals("SERIES", ignoreCase = true) }
        val hasSeries = nonCollectionItems.any { it.contentType.equals("SERIES", ignoreCase = true) }

        val availableGenres = nonCollectionItems
            .flatMap { it.genres }
            .map { it.trim() }
            .filter { it.isNotBlank() }
            .toSet()

        val configGenres = (
            config?.contentCatalog?.genres.orEmpty().map { it.name } +
                config?.searchFilters?.genres.orEmpty().map { it.name }
            )
            .map { it.trim() }
            .filter { name ->
                name.isNotBlank() &&
                    !name.contains("Test", ignoreCase = true) &&
                    availableGenres.any { it.equals(name, ignoreCase = true) }
            }

        val genreChips = if (configGenres.isNotEmpty()) configGenres else availableGenres.toList()

        return buildList {
            add("All")
            if (hasMovies) add("Movies")
            if (hasSeries) add("Series")
            addAll(genreChips)
        }.distinct()
    }

    private fun filterSections(homeData: HomeData?, selectedCategory: String): List<HomeSection> {
        val rawSections = homeData?.sections.orEmpty().filter { it.items.isNotEmpty() }
        if (selectedCategory == "All") return rawSections

        return rawSections.mapNotNull { section ->
            val isCollectionSection = section.type == "collection_carousel" || section.id == "collections"
            if (isCollectionSection) return@mapNotNull null

            val filtered = when (selectedCategory) {
                "Movies" -> section.items.filter { !it.contentType.equals("SERIES", ignoreCase = true) }
                "Series" -> section.items.filter { it.contentType.equals("SERIES", ignoreCase = true) }
                else -> section.items.filter { movie ->
                    movie.genres.any { it.equals(selectedCategory, ignoreCase = true) }
                }
            }
            if (filtered.isNotEmpty()) section.copy(items = filtered) else null
        }
    }
}
