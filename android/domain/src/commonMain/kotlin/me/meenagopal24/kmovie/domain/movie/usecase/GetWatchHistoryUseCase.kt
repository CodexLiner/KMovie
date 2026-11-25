package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetWatchHistoryUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(page: Int = 1, limit: Int = 20): Flow<ResponseResult<List<Movie>>> {
        return repository.getWatchHistory(page, limit)
    }
}

