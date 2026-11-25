package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class PersonProfileInfo(
    val id: String = "",
    val name: String = "",
    val profileUrl: String? = null,
    val totalActingCredits: Int = 0,
    val totalDirectingCredits: Int = 0
) {
    fun fullProfileUrl(baseUrl: String): String? {
        return formatAssetUrl(profileUrl, baseUrl)
    }
}

@Serializable
data class PersonDetailsData(
    val person: PersonProfileInfo = PersonProfileInfo(),
    val acting: List<Movie> = emptyList(),
    val directing: List<Movie> = emptyList()
)

@Serializable
data class GenreMoviesData(
    val genre: GenreInfo = GenreInfo(),
    val items: List<Movie> = emptyList()
)

