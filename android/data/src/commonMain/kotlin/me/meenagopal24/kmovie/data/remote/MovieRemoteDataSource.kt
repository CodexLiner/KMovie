package me.meenagopal24.kmovie.data.remote

import io.ktor.client.HttpClient
import io.ktor.client.request.get
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.data.remote.dto.HomeResponseDataDto
import me.meenagopal24.kmovie.domain.model.CastMember
import me.meenagopal24.kmovie.domain.model.HomeFeed
import me.meenagopal24.kmovie.domain.model.HomeSection
import me.meenagopal24.kmovie.domain.model.Movie

class MovieRemoteDataSource(
    private val httpClient: HttpClient
) {
    fun fetchHomeData(): Flow<ResponseResult<HomeResponseDataDto>> = executeNetworkCall {
        httpClient.get("/home")
    }

    fun formatImageUrl(path: String?): String? {
        if (path.isNullOrBlank()) return null
        return if (path.startsWith("http://") || path.startsWith("https://")) {
            path
        } else {
            "${NetworkClientConfig.baseUrl}${if (path.startsWith("/")) "" else "/"}$path"
        }
    }

    private val sampleMovies = listOf(
        Movie(
            id = "98191002-fdef-44a2-a2ae-288ecd78769a",
            title = "Interstellar",
            tagline = "Mankind was born on Earth. It was never meant to die here.",
            overview = "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel.",
            posterPath = "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fKSuV0yEG.jpg",
            voteAverage = 8.7,
            releaseDate = "2014",
            runtime = "2h 49m",
            genres = listOf("Adventure", "Drama", "Science Fiction"),
            contentRating = "PG-13",
            qualityBadge = "4K UHD",
            audioBadge = "Dolby Atmos",
            director = "Christopher Nolan",
            cast = listOf(
                CastMember("Matthew McConaughey", "Cooper"),
                CastMember("Anne Hathaway", "Brand"),
                CastMember("Jessica Chastain", "Murph")
            )
        ),
        Movie(
            id = "b630952a-8286-4690-a8f8-bbf3e0e1855f",
            title = "The Dark Knight",
            tagline = "Welcome to a world without rules.",
            overview = "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the criminal organizations.",
            posterPath = "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/nMK28192i7WJyTY9jE2Je2v0v22.jpg",
            voteAverage = 9.0,
            releaseDate = "2008",
            runtime = "2h 32m",
            genres = listOf("Action", "Crime", "Drama"),
            contentRating = "PG-13",
            qualityBadge = "4K UHD",
            audioBadge = "5.1",
            director = "Christopher Nolan"
        )
    )

    fun getMockHomeFeed(): HomeFeed {
        return HomeFeed(
            heroItems = sampleMovies,
            sections = listOf(
                HomeSection(id = "trending", title = "Trending Now", items = sampleMovies),
                HomeSection(id = "popular", title = "Popular Movies", items = sampleMovies),
                HomeSection(id = "action", title = "Action & Sci-Fi", items = sampleMovies)
            )
        )
    }

    suspend fun fetchFeaturedMovies(): List<Movie> = sampleMovies
    suspend fun fetchTrendingMovies(): List<Movie> = sampleMovies
    suspend fun fetchPopularMovies(): List<Movie> = sampleMovies
    suspend fun fetchMovieDetails(movieId: String): Movie? = sampleMovies.find { it.id == movieId } ?: sampleMovies.firstOrNull()
}
