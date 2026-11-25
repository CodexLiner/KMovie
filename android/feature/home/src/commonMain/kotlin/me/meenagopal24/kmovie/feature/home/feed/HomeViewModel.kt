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
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.config.usecase.GetAppConfigUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase

class HomeViewModel(
    private val getHomeFeedUseCase: GetHomeFeedUseCase,
    private val getAppConfigUseCase: GetAppConfigUseCase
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
            HomeUiEvent.Retry -> {
                loadAppConfig(forceRefresh = false)
                loadHomeFeed(isRefreshing = false)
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
                            startPositionMs = event.startPositionMs
                        )
                    )
                }
            }
            is HomeUiEvent.OnSeeAllClick -> {
                viewModelScope.launch {
                    _uiEffect.send(HomeUiEffect.NavigateToSeeAll(event.sectionId, event.title))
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
                    val catalogCategories = config.contentCatalog?.categories.orEmpty().map { it.name }
                    val catalogGenres = config.contentCatalog?.genres.orEmpty().map { it.name }

                    val filterCategories = config.searchFilters?.categories.orEmpty().map { it.name }
                    val filterGenres = config.searchFilters?.genres.orEmpty().map { it.name }

                    val combinedList = (listOf("All", "Movies", "Series") + catalogCategories + catalogGenres + filterCategories + filterGenres)
                        .filter { it.isNotBlank() && !it.contains("Test", ignoreCase = true) }
                        .distinct()

                    _uiState.update {
                        it.copy(
                            appConfig = config,
                            categories = combinedList
                        )
                    }
                }
            }
        }
    }

    private fun loadHomeFeed(isRefreshing: Boolean) {
        fetchJob?.cancel()
        fetchJob = viewModelScope.launch {
            if (isRefreshing) {
                _uiState.update { it.copy(isRefreshing = true) }
            } else {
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
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isRefreshing = false,
                                homeData = result.data,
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
}
