package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class HomeHero(
    val items: List<Movie> = emptyList()
)

@Serializable
data class HomeSection(
    val id: String,
    val title: String,
    val type: String? = "movie_carousel",
    val recommendationType: String? = null,
    val reason: String? = null,
    val displayOrder: Int? = null,
    val items: List<Movie> = emptyList(),
    val totalAvailable: Int? = null,
    val hasMore: Boolean = false,
    val destination: String? = null
)

@Serializable
data class HomeData(
    val hero: HomeHero? = null,
    val sections: List<HomeSection> = emptyList()
)
