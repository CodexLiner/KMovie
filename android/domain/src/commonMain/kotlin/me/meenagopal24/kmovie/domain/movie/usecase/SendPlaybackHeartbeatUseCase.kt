package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class SendPlaybackHeartbeatUseCase(
    private val movieRepository: MovieRepository
) {
    operator fun invoke(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>> {
        return movieRepository.sendPlaybackHeartbeat(request)
    }
}
