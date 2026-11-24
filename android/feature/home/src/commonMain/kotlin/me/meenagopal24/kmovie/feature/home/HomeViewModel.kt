package me.meenagopal24.kmovie.feature.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.model.Movie
import me.meenagopal24.kmovie.domain.usecase.GetFeaturedMoviesUseCase
import me.meenagopal24.kmovie.domain.usecase.GetPopularMoviesUseCase
import me.meenagopal24.kmovie.domain.usecase.GetTrendingMoviesUseCase

data class HomeUiState(
    val featuredMovies: ResponseResult<List<Movie>> = ResponseResult.Loading,
    val trendingMovies: ResponseResult<List<Movie>> = ResponseResult.Loading,
    val popularMovies: ResponseResult<List<Movie>> = ResponseResult.Loading
)

class HomeViewModel(
    private val getFeaturedMoviesUseCase: GetFeaturedMoviesUseCase,
    private val getTrendingMoviesUseCase: GetTrendingMoviesUseCase,
    private val getPopularMoviesUseCase: GetPopularMoviesUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(HomeUiState())
    val uiState: StateFlow<HomeUiState> = _uiState.asStateFlow()

    init {
        loadHomeData()
    }

    fun loadHomeData() {
        viewModelScope.launch {
            getFeaturedMoviesUseCase().collect { result ->
                _uiState.value = _uiState.value.copy(featuredMovies = result)
            }
        }
        viewModelScope.launch {
            getTrendingMoviesUseCase().collect { result ->
                _uiState.value = _uiState.value.copy(trendingMovies = result)
            }
        }
        viewModelScope.launch {
            getPopularMoviesUseCase().collect { result ->
                _uiState.value = _uiState.value.copy(popularMovies = result)
            }
        }
    }
}
