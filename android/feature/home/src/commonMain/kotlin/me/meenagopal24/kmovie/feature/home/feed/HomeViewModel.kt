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
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase

class HomeViewModel(
    private val getHomeFeedUseCase: GetHomeFeedUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(HomeUiState())
    val uiState: StateFlow<HomeUiState> = _uiState.asStateFlow()

    private val _uiEffect = Channel<HomeUiEffect>(Channel.BUFFERED)
    val uiEffect: Flow<HomeUiEffect> = _uiEffect.receiveAsFlow()

    private var fetchJob: Job? = null

    init {
        onEvent(HomeUiEvent.LoadFeed)
    }

    fun onEvent(event: HomeUiEvent) {
        when (event) {
            HomeUiEvent.LoadFeed -> loadHomeFeed(isRefreshing = false)
            HomeUiEvent.RefreshFeed -> loadHomeFeed(isRefreshing = true)
            HomeUiEvent.Retry -> loadHomeFeed(isRefreshing = false)
            is HomeUiEvent.OnMovieClick -> {
                viewModelScope.launch {
                    _uiEffect.send(HomeUiEffect.NavigateToMovieDetails(event.movieId))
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
