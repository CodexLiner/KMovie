package me.meenagopal24.kmovie.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class HomeResponseDataDto(
    val hero: HomeHeroDataDto? = null,
    val sections: List<HomeSectionDto> = emptyList()
)

@Serializable
data class HomeHeroDataDto(
    val items: List<HeroMovieItemDto> = emptyList()
)

@Serializable
data class HeroMovieItemDto(
    val id: String,
    val title: String,
    val description: String? = null,
    val posterUrl: String? = null,
    val backdropUrl: String? = null,
    val logoUrl: String? = null,
    val releaseYear: Int? = null,
    val runtime: Int? = null,
    val ageRating: String? = null,
    val genres: List<String> = emptyList(),
    val isPremium: Boolean = false,
    val isFeatured: Boolean = false,
    val trailerAvailable: Boolean = false,
    val primaryAction: String? = null,
    val secondaryAction: String? = null,
    val isInWatchlist: Boolean = false
)

@Serializable
data class HomeSectionDto(
    val id: String,
    val title: String,
    val type: String? = null,
    val displayOrder: Int? = null,
    val items: List<MovieItemDto> = emptyList(),
    val totalAvailable: Int? = null,
    val hasMore: Boolean = false,
    val destination: String? = null
)

@Serializable
data class MovieItemDto(
    val id: String,
    val title: String,
    val originalTitle: String? = null,
    val overview: String? = null,
    val posterUrl: String? = null,
    val backdropUrl: String? = null,
    val releaseDate: String? = null,
    val releaseYear: Int? = null,
    val runtime: Int? = null,
    val genres: List<String> = emptyList(),
    val language: String? = null,
    val ageRating: String? = null,
    val director: String? = null,
    val rating: Double? = null,
    val isPremium: Boolean = false,
    val isFeatured: Boolean = false,
    val isInWatchlist: Boolean = false,
    val isContinueWatching: Boolean = false,
    val watchProgress: Float? = null,
    val playbackAvailable: Boolean = false
)
