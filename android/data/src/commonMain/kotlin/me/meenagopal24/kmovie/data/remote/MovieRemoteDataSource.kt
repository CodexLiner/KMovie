package me.meenagopal24.kmovie.data.remote

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import me.meenagopal24.kmovie.domain.model.Movie

class MovieRemoteDataSource(
    private val httpClient: HttpClient
) {
    suspend fun fetchPopularMovies(): List<Movie> {
        // Sample data fallback or API call
        return listOf(
            Movie(
                id = "1",
                title = "Inception",
                overview = "A thief who steals corporate secrets through the use of dream-sharing technology.",
                voteAverage = 8.8,
                releaseDate = "2010-07-16"
            ),
            Movie(
                id = "2",
                title = "Interstellar",
                overview = "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival.",
                voteAverage = 8.6,
                releaseDate = "2014-11-07"
            ),
            Movie(
                id = "3",
                title = "The Dark Knight",
                overview = "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham.",
                voteAverage = 9.0,
                releaseDate = "2008-07-18"
            )
        )
    }
}
