package me.meenagopal24.kmovie.feature.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.model.Movie
import me.meenagopal24.kmovie.domain.usecase.GetPopularMoviesUseCase

class HomeViewModel(
    private val getPopularMoviesUseCase: GetPopularMoviesUseCase
) : ViewModel() {

    private val _moviesState = MutableStateFlow<ResponseResult<List<Movie>>>(ResponseResult.Loading)
    val moviesState: StateFlow<ResponseResult<List<Movie>>> = _moviesState.asStateFlow()

    init {
        loadPopularMovies()
    }

    fun loadPopularMovies() {
        viewModelScope.launch {
            getPopularMoviesUseCase().collect { result ->
                _moviesState.value = result
            }
        }
    }
}
