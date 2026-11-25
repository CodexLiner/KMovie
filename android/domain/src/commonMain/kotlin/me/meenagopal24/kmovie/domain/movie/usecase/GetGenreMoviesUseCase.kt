package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.GenreMoviesData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetGenreMoviesUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(genreId: String, page: Int = 1, limit: Int = 20): Flow<ResponseResult<GenreMoviesData>> {
        return repository.getGenreMovies(genreId, page, limit)
    }
}

