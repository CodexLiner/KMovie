package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class WatchlistStatusData(
    val inWatchlist: Boolean = false,
    val movieId: String = ""
) {
    val status: Boolean
        get() = inWatchlist
}

@Serializable
data class MovieLikeStatusData(
    val isLiked: Boolean = false,
    val movieId: String = "",
    val likeCount: Int = 0
)
