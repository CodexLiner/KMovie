package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class RemoveFromContinueWatchingUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(movieId: String): Flow<ResponseResult<Unit>> {
        return repository.removeFromContinueWatching(movieId)
    }
}

