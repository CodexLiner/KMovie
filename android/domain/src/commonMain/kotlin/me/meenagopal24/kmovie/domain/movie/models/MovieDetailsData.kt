package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class GenreInfo(
    val id: Long? = null,
    val name: String = "",
    val slug: String? = null
)

@Serializable
data class CategoryInfo(
    val id: Long? = null,
    val name: String = "",
    val slug: String? = null
)

@Serializable
data class AudioLanguageInfo(
    val code: String = "",
    val label: String = "",
    val codec: String? = null,
    val channels: Int? = null,
    val isDefault: Boolean = false
)

@Serializable
data class SubtitleLanguageInfo(
    val id: String? = null,
    val code: String = "",
    val label: String = "",
    val isDefault: Boolean = false
)

@Serializable
data class MovieDetailsRaw(
    val id: String,
    val title: String = "",
    val originalTitle: String? = null,
    val overview: String? = null,
    val releaseDate: String? = null,
    val releaseYear: Int? = null,
    val runtime: Int? = null,
    val originalLanguage: String? = null,
    val ageRating: String? = null,
    val director: String? = null,
    val writers: List<String> = emptyList(),
    val rating: Double? = null,
    val viewCount: Long? = null,
    val isFeatured: Boolean = false,
    val isPremium: Boolean = false,
    val imdbId: String? = null,
    val tmdbId: Long? = null,
    val genres: List<GenreInfo> = emptyList(),
    val categories: List<CategoryInfo> = emptyList(),
    val contentLabels: List<String> = emptyList()
)

@Serializable
data class MovieImages(
    val posterUrl: String? = null,
    val backdropUrl: String? = null,
    val logoUrl: String? = null
)

@Serializable
data class MovieMedia(
    val playbackAvailable: Boolean = false,
    val streamingQualities: List<String> = emptyList(),
    val audioLanguages: List<AudioLanguageInfo> = emptyList(),
    val subtitleLanguages: List<SubtitleLanguageInfo> = emptyList(),
    val trailers: List<String> = emptyList(),
    val requiresSubscription: Boolean = false,
    val canPlay: Boolean = false
)

@Serializable
data class MovieUserState(
    val isInWatchlist: Boolean = false,
    val isCurrentlyWatching: Boolean = false,
    val watchProgress: Float? = null,
    val isCompleted: Boolean = false
)

@Serializable
data class MovieDetailsData(
    val movie: MovieDetailsRaw,
    val images: MovieImages? = null,
    val cast: List<CastMember> = emptyList(),
    val media: MovieMedia? = null,
    val userState: MovieUserState? = null,
    val similar: List<Movie> = emptyList(),
    val sections: List<HomeSection> = emptyList()
) {
    fun fullBackdropUrl(baseUrl: String): String? {
        val url = images?.backdropUrl ?: return null
        return if (url.startsWith("http://") || url.startsWith("https://")) url else "${baseUrl.removeSuffix("/")}/${url.removePrefix("/")}"
    }

    fun fullPosterUrl(baseUrl: String): String? {
        val url = images?.posterUrl ?: return null
        return if (url.startsWith("http://") || url.startsWith("https://")) url else "${baseUrl.removeSuffix("/")}/${url.removePrefix("/")}"
    }

    val displayRating: String
        get() = movie.rating?.takeIf { it > 0 }?.let { "★ $it" } ?: ""

    val formattedRuntime: String
        get() = movie.runtime?.let { "${it / 60}h ${it % 60}m" } ?: ""

    val displayYear: String
        get() = movie.releaseYear?.toString() ?: movie.releaseDate?.take(4) ?: ""

    val contentRating: String
        get() = movie.ageRating.orEmpty().ifEmpty { "PG-13" }

    val qualityBadge: String
        get() = if (movie.isPremium) "4K UHD" else "HD"

    val audioBadge: String
        get() = "5.1"
}
