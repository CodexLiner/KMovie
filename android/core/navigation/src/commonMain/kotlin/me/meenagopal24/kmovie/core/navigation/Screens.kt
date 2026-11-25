package me.meenagopal24.kmovie.core.navigation

import kotlinx.serialization.Serializable

@Serializable
sealed class Screens {

    @Serializable
    data object Splash : Screens()

    @Serializable
    data object Home : Screens()

    @Serializable
    data object Search : Screens()

    @Serializable
    data object Watchlist : Screens()

    @Serializable
    data class MovieDetails(val movieId: String) : Screens()

    @Serializable
    data class SectionSeeAll(
        val sectionId: String,
        val title: String
    ) : Screens()

    @Serializable
    data class CollectionDetails(
        val collectionId: String,
        val title: String
    ) : Screens()

    @Serializable
    data class PersonDetails(
        val personId: String,
        val name: String = ""
    ) : Screens()

    @Serializable
    data class GenreBrowse(
        val genreId: String,
        val title: String
    ) : Screens()

    @Serializable
    data object WatchHistory : Screens()

    @Serializable
    data class Player(
        val movieId: String,
        val episodeId: String? = null,
        val title: String = "",
        val videoUrl: String = "",
        val startPositionMs: Long? = null
    ) : Screens()

    @Serializable
    data object Login : Screens()

    @Serializable
    data object Register : Screens()

    @Serializable
    data object Profile : Screens()

    @Serializable
    data object ActiveDevices : Screens()
}
