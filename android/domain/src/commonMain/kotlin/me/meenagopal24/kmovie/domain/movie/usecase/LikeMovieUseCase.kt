package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.MovieLikeStatusData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class LikeMovieUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(movieId: String): Flow<ResponseResult<MovieLikeStatusData>> =
        repository.likeMovie(movieId)
}

class UnlikeMovieUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(movieId: String): Flow<ResponseResult<MovieLikeStatusData>> =
        repository.unlikeMovie(movieId)
}

