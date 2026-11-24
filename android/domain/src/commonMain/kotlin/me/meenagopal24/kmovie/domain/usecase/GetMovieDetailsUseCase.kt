package me.meenagopal24.kmovie.domain.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.model.Movie
import me.meenagopal24.kmovie.domain.repository.MovieRepository

class GetMovieDetailsUseCase(
    private val movieRepository: MovieRepository
) {
    operator fun invoke(movieId: String): Flow<ResponseResult<Movie>> {
        return movieRepository.getMovieDetails(movieId)
    }
}
