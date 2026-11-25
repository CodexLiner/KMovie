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
import me.meenagopal24.kmovie.domain.movie.usecase.AddToWatchlistUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.LikeMovieUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.RemoveFromWatchlistUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.UnlikeMovieUseCase

class MovieDetailsViewModel(
    private val getMovieDetailsUseCase: GetMovieDetailsUseCase,
    private val addToWatchlistUseCase: AddToWatchlistUseCase,
    private val removeFromWatchlistUseCase: RemoveFromWatchlistUseCase,
    private val likeMovieUseCase: LikeMovieUseCase,
    private val unlikeMovieUseCase: UnlikeMovieUseCase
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
            is MovieDetailsUiEvent.RefreshDetails -> loadMovieDetails(event.movieId, isRefresh = true)
            MovieDetailsUiEvent.PlayMovie -> {
                currentMovieId?.let { id ->
                    viewModelScope.launch {
                        _uiEffect.send(MovieDetailsUiEffect.PlayMedia(id))
                    }
                }
            }
            MovieDetailsUiEvent.PlayMovieFromStart -> {
                currentMovieId?.let { id ->
                    viewModelScope.launch {
                        _uiEffect.send(MovieDetailsUiEffect.PlayMediaFromStart(id))
                    }
                }
            }
            MovieDetailsUiEvent.ToggleWatchlist -> toggleWatchlist()
            MovieDetailsUiEvent.ToggleLike -> toggleLike()
            is MovieDetailsUiEvent.OnMovieClick -> {
                viewModelScope.launch {
                    _uiEffect.send(MovieDetailsUiEffect.NavigateToMovie(event.movieId))
                }
            }
        }
    }

    private fun toggleWatchlist() {
        val movieId = currentMovieId ?: return
        val currentlyInWatchlist = _uiState.value.isInWatchlist

        viewModelScope.launch {
            if (currentlyInWatchlist) {
                removeFromWatchlistUseCase(movieId).collect { result ->
                    when (result) {
                        is ResponseResult.Success -> {
                            _uiState.update { it.copy(isInWatchlist = false) }
                            _uiEffect.send(MovieDetailsUiEffect.ShowToast("Removed from Watchlist"))
                        }
                        is ResponseResult.Error -> {
                            _uiEffect.send(MovieDetailsUiEffect.ShowToast(result.message.ifEmpty { "Failed to update watchlist" }))
                        }
                        else -> {}
                    }
                }
            } else {
                addToWatchlistUseCase(movieId).collect { result ->
                    when (result) {
                        is ResponseResult.Success -> {
                            _uiState.update { it.copy(isInWatchlist = true) }
                            _uiEffect.send(MovieDetailsUiEffect.ShowToast("Added to Watchlist"))
                        }
                        is ResponseResult.Error -> {
                            _uiEffect.send(MovieDetailsUiEffect.ShowToast(result.message.ifEmpty { "Failed to update watchlist" }))
                        }
                        else -> {}
                    }
                }
            }
        }
    }

    private fun toggleLike() {
        val movieId = currentMovieId ?: return
        val currentlyLiked = _uiState.value.isLiked

        viewModelScope.launch {
            val flow = if (currentlyLiked) unlikeMovieUseCase(movieId) else likeMovieUseCase(movieId)
            flow.collect { result ->
                when (result) {
                    is ResponseResult.Success -> {
                        val data = result.data
                        _uiState.update {
                            it.copy(
                                isLiked = data.isLiked,
                                likeCount = data.likeCount
                            )
                        }
                        _uiEffect.send(
                            MovieDetailsUiEffect.ShowToast(
                                if (data.isLiked) "Liked" else "Like removed"
                            )
                        )
                    }
                    is ResponseResult.Error -> {
                        _uiEffect.send(
                            MovieDetailsUiEffect.ShowToast(
                                result.message.ifEmpty { "Failed to update like" }
                            )
                        )
                    }
                    else -> {}
                }
            }
        }
    }

    fun loadMovieDetails(movieId: String, isRefresh: Boolean = false) {
        if (!isRefresh && currentMovieId == movieId && _uiState.value.details != null && !_uiState.value.isError) return
        currentMovieId = movieId

        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            if (isRefresh && _uiState.value.details != null) {
                _uiState.update { it.copy(isRefreshing = true, errorMessage = null, isNetworkError = false) }
            } else {
                _uiState.update { it.copy(isLoading = true, errorMessage = null, isNetworkError = false) }
            }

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
                                isRefreshing = false,
                                details = details,
                                isInWatchlist = details.userState?.isInWatchlist ?: false,
                                isLiked = details.userState?.isLiked ?: false,
                                likeCount = details.userState?.likeCount ?: 0,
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
                                errorMessage = result.message.ifEmpty { "Failed to load movie details" },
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
