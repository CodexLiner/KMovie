package me.meenagopal24.kmovie.feature.home.details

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
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase

class MovieDetailsViewModel(
    private val getMovieDetailsUseCase: GetMovieDetailsUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(MovieDetailsUiState())
    val uiState: StateFlow<MovieDetailsUiState> = _uiState.asStateFlow()

    private val _uiEffect = Channel<MovieDetailsUiEffect>(Channel.BUFFERED)
    val uiEffect: Flow<MovieDetailsUiEffect> = _uiEffect.receiveAsFlow()

    private var loadJob: Job? = null
    private var currentMovieId: String? = null

    fun onEvent(event: MovieDetailsUiEvent) {
        when (event) {
            is MovieDetailsUiEvent.LoadDetails -> loadMovieDetails(event.movieId)
            MovieDetailsUiEvent.PlayMovie -> {
                currentMovieId?.let { id ->
                    viewModelScope.launch {
                        _uiEffect.send(MovieDetailsUiEffect.PlayMedia(id))
                    }
                }
            }
            MovieDetailsUiEvent.ToggleWatchlist -> {
                _uiState.update { it.copy(isInWatchlist = !it.isInWatchlist) }
                viewModelScope.launch {
                    val status = if (_uiState.value.isInWatchlist) "Added to Watchlist" else "Removed from Watchlist"
                    _uiEffect.send(MovieDetailsUiEffect.ShowToast(status))
                }
            }
            is MovieDetailsUiEvent.OnMovieClick -> {
                viewModelScope.launch {
                    _uiEffect.send(MovieDetailsUiEffect.NavigateToMovie(event.movieId))
                }
            }
        }
    }

    fun loadMovieDetails(movieId: String) {
        if (currentMovieId == movieId && _uiState.value.details != null && !_uiState.value.isError) return
        currentMovieId = movieId

        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, isNetworkError = false) }

            getMovieDetailsUseCase(movieId).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        if (_uiState.value.details == null) {
                            _uiState.update { it.copy(isLoading = true, errorMessage = null, isNetworkError = false) }
                        }
                    }

                    is ResponseResult.Success -> {
                        val details = result.data
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                details = details,
                                isInWatchlist = details.userState?.isInWatchlist ?: false,
                                errorMessage = null,
                                isNetworkError = false
                            )
                        }
                    }

                    is ResponseResult.Error -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                errorMessage = result.message.ifEmpty { "Failed to load movie details" },
                                isNetworkError = false
                            )
                        }
                    }

                    ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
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
