package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.PlaybackStopRequest
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class StopPlaybackSessionUseCase(
    private val movieRepository: MovieRepository
) {
    operator fun invoke(sessionToken: String): Flow<ResponseResult<Unit>> {
        return movieRepository.stopPlayback(PlaybackStopRequest(sessionToken = sessionToken))
    }
}

