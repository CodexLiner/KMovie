package me.meenagopal24.kmovie.domain.movie.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.PersonDetailsData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class GetPersonDetailsUseCase(
    private val repository: MovieRepository
) {
    operator fun invoke(personId: String, page: Int = 1, limit: Int = 20): Flow<ResponseResult<PersonDetailsData>> {
        return repository.getPersonDetails(personId, page, limit)
    }
}

