package me.meenagopal24.kmovie.domain.model

import kotlinx.serialization.Serializable

@Serializable
data class CastMember(
    val name: String,
    val character: String,
    val avatarUrl: String? = null
)

@Serializable
data class Movie(
    val id: String,
    val title: String,
    val tagline: String = "",
    val overview: String,
    val posterPath: String? = null,
    val backdropPath: String? = null,
    val voteAverage: Double = 0.0,
    val releaseDate: String = "",
    val runtime: String = "",
    val genres: List<String> = emptyList(),
    val contentRating: String = "PG-13",
    val qualityBadge: String = "4K UHD",
    val audioBadge: String = "5.1",
    val director: String = "",
    val cast: List<CastMember> = emptyList()
)
