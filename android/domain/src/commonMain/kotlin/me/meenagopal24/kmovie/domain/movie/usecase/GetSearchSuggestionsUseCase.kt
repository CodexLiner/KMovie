package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.SearchSuggestionsData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetSearchSuggestionsUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(query: String): Flow<ResponseResult<SearchSuggestionsData>> {
        return repository.getSearchSuggestions(query)
    }
}

