package me.meenagopal24.kmovie.domain.repository

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.model.Movie

interface MovieRepository {
    fun getPopularMovies(): Flow<ResponseResult<List<Movie>>>
}
