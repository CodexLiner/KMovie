package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.SearchFiltersData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetSearchFiltersUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(): Flow<ResponseResult<SearchFiltersData>> {
        return repository.getSearchFilters()
    }
}

