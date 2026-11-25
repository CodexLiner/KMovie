package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetCollectionMoviesUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(collectionId: String, page: Int, limit: Int = 20): Flow<ResponseResult<List<Movie>>> {
        return repository.getCollectionMovies(collectionId, page, limit)
    }
}

