package me.meenagopal24.kmovie.domain.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.model.HomeFeed
import me.meenagopal24.kmovie.domain.repository.MovieRepository

class GetHomeFeedUseCase(
    private val movieRepository: MovieRepository
) {
    operator fun invoke(): Flow<ResponseResult<HomeFeed>> {
        return movieRepository.getHomeFeed()
    }
}
