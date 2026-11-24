package me.meenagopal24.kmovie.core.navigation

import kotlinx.serialization.Serializable

@Serializable
sealed class Screens {

    @Serializable
    data object Splash : Screens()

    @Serializable
    data object Home : Screens()

    @Serializable
    data class MovieDetails(val movieId: String) : Screens()

    @Serializable
    data class Player(
        val movieId: String,
        val title: String = "Severance S1 E02",
        val videoUrl: String = ""
    ) : Screens()

    @Serializable
    data object Login : Screens()

    @Serializable
    data object Profile : Screens()
}
