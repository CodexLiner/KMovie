package me.meenagopal24.kmovie.domain.model

data class HomeSection(
    val id: String,
    val title: String,
    val type: String = "movie_carousel",
    val items: List<Movie> = emptyList(),
    val hasMore: Boolean = false,
    val destination: String? = null
)

data class HomeFeed(
    val heroItems: List<Movie> = emptyList(),
    val sections: List<HomeSection> = emptyList()
)
