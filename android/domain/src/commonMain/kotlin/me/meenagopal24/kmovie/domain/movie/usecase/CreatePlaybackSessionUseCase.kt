package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.PlaybackSessionData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class CreatePlaybackSessionUseCase(
    private val movieRepository: MovieRepository
) {
    operator fun invoke(movieId: String, episodeId: String? = null): Flow<ResponseResult<PlaybackSessionData>> {
        return movieRepository.createPlaybackSession(movieId, episodeId)
    }
}
