package me.meenagopal24.kmovie.data.remote

import io.ktor.client.HttpClient
import me.meenagopal24.kmovie.domain.model.CastMember
import me.meenagopal24.kmovie.domain.model.Movie

class MovieRemoteDataSource(
    private val httpClient: HttpClient
) {
    private val sampleMovies = listOf(
        Movie(
            id = "1",
            title = "Dune: Part Two",
            tagline = "Long live the fighters.",
            overview = "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.",
            posterPath = "https://image.tmdb.org/t/p/w500/1pdfLPoLStWDYRStA2h8KVfZuqn.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s52YIG1.jpg",
            voteAverage = 8.7,
            releaseDate = "2024",
            runtime = "2h 46m",
            genres = listOf("Sci-Fi", "Adventure", "Action"),
            contentRating = "PG-13",
            qualityBadge = "4K UHD",
            audioBadge = "Dolby Atmos",
            director = "Denis Villeneuve",
            cast = listOf(
                CastMember("Timothée Chalamet", "Paul Atreides"),
                CastMember("Zendaya", "Chani"),
                CastMember("Rebecca Ferguson", "Lady Jessica"),
                CastMember("Javier Bardem", "Stilgar"),
                CastMember("Austin Butler", "Feyd-Rautha Harkonnen")
            )
        ),
        Movie(
            id = "2",
            title = "Inception",
            tagline = "Your mind is the scene of the crime.",
            overview = "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.",
            posterPath = "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/8ZTVqvKDQ8emSGUEMjsS4yHAi4L.jpg",
            voteAverage = 8.8,
            releaseDate = "2010",
            runtime = "2h 28m",
            genres = listOf("Action", "Sci-Fi", "Thriller"),
            contentRating = "PG-13",
            qualityBadge = "4K UHD",
            audioBadge = "5.1",
            director = "Christopher Nolan",
            cast = listOf(
                CastMember("Leonardo DiCaprio", "Cobb"),
                CastMember("Joseph Gordon-Levitt", "Arthur"),
                CastMember("Elliot Page", "Ariadne"),
                CastMember("Tom Hardy", "Eames"),
                CastMember("Ken Watanabe", "Saito")
            )
        ),
        Movie(
            id = "3",
            title = "Interstellar",
            tagline = "Mankind was born on Earth. It was never meant to die here.",
            overview = "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.",
            posterPath = "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fKSuV0yEG.jpg",
            voteAverage = 8.7,
            releaseDate = "2014",
            runtime = "2h 49m",
            genres = listOf("Adventure", "Drama", "Sci-Fi"),
            contentRating = "PG-13",
            qualityBadge = "4K UHD",
            audioBadge = "DTS-HD",
            director = "Christopher Nolan",
            cast = listOf(
                CastMember("Matthew McConaughey", "Cooper"),
                CastMember("Anne Hathaway", "Brand"),
                CastMember("Jessica Chastain", "Murph"),
                CastMember("Michael Caine", "Professor Brand")
            )
        ),
        Movie(
            id = "4",
            title = "The Dark Knight",
            tagline = "Welcome to a world without rules.",
            overview = "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
            posterPath = "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/nMK28192i7WJyTY9jE2Je2v0v22.jpg",
            voteAverage = 9.0,
            releaseDate = "2008",
            runtime = "2h 32m",
            genres = listOf("Action", "Crime", "Drama"),
            contentRating = "PG-13",
            qualityBadge = "4K UHD",
            audioBadge = "Dolby Surround",
            director = "Christopher Nolan",
            cast = listOf(
                CastMember("Christian Bale", "Bruce Wayne / Batman"),
                CastMember("Heath Ledger", "Joker"),
                CastMember("Aaron Eckhart", "Harvey Dent"),
                CastMember("Gary Oldman", "Jim Gordon")
            )
        ),
        Movie(
            id = "5",
            title = "Oppenheimer",
            tagline = "The world forever changes.",
            overview = "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb during World War II.",
            posterPath = "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGvC2gu1fFi.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/fm6KqX-D0mH0n0y-w5n8.jpg",
            voteAverage = 8.9,
            releaseDate = "2023",
            runtime = "3h 00m",
            genres = listOf("Biography", "Drama", "History"),
            contentRating = "R",
            qualityBadge = "4K UHD",
            audioBadge = "IMAX Enhanced",
            director = "Christopher Nolan",
            cast = listOf(
                CastMember("Cillian Murphy", "J. Robert Oppenheimer"),
                CastMember("Emily Blunt", "Katherine Oppenheimer"),
                CastMember("Matt Damon", "Leslie Groves"),
                CastMember("Robert Downey Jr.", "Lewis Strauss")
            )
        ),
        Movie(
            id = "6",
            title = "Blade Runner 2049",
            tagline = "The key to the future is finally unearthed.",
            overview = "Young Blade Runner K's discovery of a long-buried secret leads him to track down former Blade Runner Rick Deckard, who's been missing for thirty years.",
            posterPath = "https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg",
            backdropPath = "https://image.tmdb.org/t/p/w1280/sA2v3Ch0N7J1Q5Kz7N.jpg",
            voteAverage = 8.6,
            releaseDate = "2017",
            runtime = "2h 44m",
            genres = listOf("Sci-Fi", "Mystery", "Drama"),
            contentRating = "R",
            qualityBadge = "4K UHD",
            audioBadge = "Dolby Atmos",
            director = "Denis Villeneuve",
            cast = listOf(
                CastMember("Ryan Gosling", "K"),
                CastMember("Harrison Ford", "Rick Deckard"),
                CastMember("Ana de Armas", "Joi"),
                CastMember("Sylvia Hoeks", "Luv")
            )
        )
    )

    suspend fun fetchFeaturedMovies(): List<Movie> = sampleMovies.take(3)

    suspend fun fetchTrendingMovies(): List<Movie> = sampleMovies.sortedByDescending { it.voteAverage }

    suspend fun fetchPopularMovies(): List<Movie> = sampleMovies

    suspend fun fetchMovieDetails(movieId: String): Movie? = sampleMovies.find { it.id == movieId } ?: sampleMovies.firstOrNull()
}
