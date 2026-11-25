package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.HomeSection
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetSectionItemsUseCase(
    private val movieRepository: MovieRepository
) {
    operator fun invoke(sectionId: String, page: Int, limit: Int = 20): Flow<ResponseResult<HomeSection>> {
        return movieRepository.getSectionItems(sectionId, page, limit)
    }
}

