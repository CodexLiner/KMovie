package me.meenagopal24.kmovie.data.movie

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flowOf
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class MovieRepositoryImpl(
    private val remoteDataSource: MovieRemoteDataSource
) : MovieRepository {

    override fun getHomeFeed(): Flow<ResponseResult<HomeData>> {
        return remoteDataSource.fetchHomeData()
    }

    override fun getMovieDetails(movieId: String): Flow<ResponseResult<Movie>> {
        return flowOf(ResponseResult.Error(message = "Movie details API endpoint not configured"))
    }
}
