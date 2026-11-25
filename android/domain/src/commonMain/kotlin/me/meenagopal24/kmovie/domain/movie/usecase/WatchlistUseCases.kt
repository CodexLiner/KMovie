package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.WatchlistStatusData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class CheckWatchlistStatusUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(movieId: String): Flow<ResponseResult<WatchlistStatusData>> {
        return repository.checkWatchlistStatus(movieId)
    }
}

class AddToWatchlistUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(movieId: String): Flow<ResponseResult<Unit>> {
        return repository.addToWatchlist(movieId)
    }
}

class RemoveFromWatchlistUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(movieId: String): Flow<ResponseResult<Unit>> {
        return repository.removeFromWatchlist(movieId)
    }
}
