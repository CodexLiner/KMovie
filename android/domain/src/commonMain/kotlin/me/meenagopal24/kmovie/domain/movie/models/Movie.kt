package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class WatchProgressData(
    val positionSeconds: Long? = null,
    val totalDurationSeconds: Long? = null,
    val progressPercentage: Double? = null
)

@Serializable
data class CastMember(
    val id: String? = null,
    val name: String = "",
    val character: String? = null,
    val characterName: String? = null,
    val avatarUrl: String? = null,
    val profileUrl: String? = null,
    val castOrder: Int? = null
) {
    val displayCharacter: String
        get() = characterName ?: character ?: ""

    fun fullProfileUrl(baseUrl: String): String? {
        val url = profileUrl ?: avatarUrl ?: return null
        return if (url.startsWith("http://") || url.startsWith("https://")) url else "${baseUrl.removeSuffix("/")}/${url.removePrefix("/")}"
    }
}

@Serializable
data class Movie(
    val id: String = "",
    val title: String = "",
    val originalTitle: String? = null,
    val description: String? = null,
    val overview: String? = null,
    val tagline: String? = null,
    val posterUrl: String? = null,
    val backdropUrl: String? = null,
    val logoUrl: String? = null,
    val releaseDate: String? = null,
    val releaseYear: Int? = null,
    val runtime: Int? = null,
    val genres: List<String> = emptyList(),
    val language: String? = null,
    val ageRating: String? = null,
    val director: String? = null,
    val rating: Double? = null,
    val voteAverage: Double = 0.0,
    val isPremium: Boolean = false,
    val isFeatured: Boolean = false,
    val trailerAvailable: Boolean = false,
    val primaryAction: String? = null,
    val secondaryAction: String? = null,
    val isInWatchlist: Boolean = false,
    val isContinueWatching: Boolean = false,
    val watchProgress: WatchProgressData? = null,
    val playbackAvailable: Boolean = false,
    val recommendationReason: String? = null,
    val cast: List<CastMember> = emptyList(),
    val slug: String? = null,
    val is_featured: Boolean? = null,
    val display_order: Int? = null,
    val created_at: String? = null,
    val updated_at: String? = null,
    val backdrop_url: String? = null,
    val poster_url: String? = null,
    val movie_count: String? = null,
    val preview_movies: List<Movie> = emptyList()
) {
    val displayOverview: String
        get() = description ?: overview ?: ""

    val displayRating: String
        get() {
            val score = rating ?: voteAverage.takeIf { it > 0 }
            return score?.let { "★ $it" } ?: ""
        }

    val formattedRuntime: String
        get() = runtime?.let { "${it / 60}h ${it % 60}m" } ?: ""

    val displayYear: String
        get() = releaseYear?.toString() ?: releaseDate?.take(4) ?: ""

    val contentRating: String
        get() = ageRating.orEmpty().ifEmpty { "PG-13" }

    val qualityBadge: String
        get() = if (isPremium) "4K UHD" else "HD"

    val audioBadge: String
        get() = "5.1"

    val progressFraction: Float
        get() {
            val progress = watchProgress ?: return 0f
            val pct = progress.progressPercentage
            if (pct != null && pct > 0) {
                return (pct.toFloat() / 100f).coerceIn(0f, 1f)
            }
            val pos = progress.positionSeconds ?: 0L
            val dur = progress.totalDurationSeconds ?: 0L
            return if (dur > 0) (pos.toFloat() / dur.toFloat()).coerceIn(0f, 1f) else 0f
        }

    fun fullPosterUrl(baseUrl: String): String? {
        val url = posterUrl ?: poster_url ?: return null
        return if (url.startsWith("http://") || url.startsWith("https://")) url else "${baseUrl.removeSuffix("/")}/${url.removePrefix("/")}"
    }

    fun fullBackdropUrl(baseUrl: String): String? {
        val url = backdropUrl ?: backdrop_url ?: return null
        return if (url.startsWith("http://") || url.startsWith("https://")) url else "${baseUrl.removeSuffix("/")}/${url.removePrefix("/")}"
    }
}
