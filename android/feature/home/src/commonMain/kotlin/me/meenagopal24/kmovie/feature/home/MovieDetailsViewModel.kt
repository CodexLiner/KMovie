package me.meenagopal24.kmovie.feature.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase

data class MovieDetailsUiState(
    val movie: ResponseResult<Movie> = ResponseResult.Loading,
    val recommendations: ResponseResult<List<Movie>> = ResponseResult.Loading
)

class MovieDetailsViewModel(
    private val getMovieDetailsUseCase: GetMovieDetailsUseCase,
    private val getHomeFeedUseCase: GetHomeFeedUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(MovieDetailsUiState())
    val uiState: StateFlow<MovieDetailsUiState> = _uiState.asStateFlow()

    fun loadMovieDetails(movieId: String) {
        viewModelScope.launch {
            getMovieDetailsUseCase(movieId).collect { result ->
                _uiState.value = _uiState.value.copy(movie = result)
            }
        }
    }
}
