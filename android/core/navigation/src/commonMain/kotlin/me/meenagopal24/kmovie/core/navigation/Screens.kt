package me.meenagopal24.kmovie.core.navigation

import kotlinx.serialization.Serializable

@Serializable
sealed class Screens {

    @Serializable
    data object Home : Screens()

    @Serializable
    data class MovieDetails(val movieId: String) : Screens()
}
