package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.SearchResultData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class SearchMoviesUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(
        query: String? = null,
        genre: String? = null,
        isPremium: Boolean? = null,
        sortBy: String? = null,
        page: Int = 1,
        limit: Int = 20
    ): Flow<ResponseResult<SearchResultData>> {
        return repository.searchMovies(query, genre, isPremium, sortBy, page, limit)
    }
}

