package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetHomeFeedUseCase(
    private val movieRepository: MovieRepository
) {
    operator fun invoke(): Flow<ResponseResult<HomeData>> {
        return movieRepository.getHomeFeed()
    }
}
