package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class SearchGenreFilter(
    val id: Long = 0,
    val name: String = "",
    val slug: String = ""
)

@Serializable
data class SearchFilterOption(
    val label: String = "",
    val value: String = ""
)

@Serializable
data class SearchFiltersData(
    val genres: List<SearchGenreFilter> = emptyList(),
    val contentTypes: List<SearchFilterOption> = emptyList(),
    val sortOptions: List<SearchFilterOption> = emptyList()
)

@Serializable
data class SearchSuggestionItem(
    val text: String = "",
    val type: String = "",
    val id: String? = null,
    val slug: String? = null
)

@Serializable
data class SearchSuggestionsData(
    val query: String = "",
    val suggestions: List<SearchSuggestionItem> = emptyList()
)

@Serializable
data class SearchMoviesPage(
    val items: List<Movie> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val totalPages: Int = 1
)

@Serializable
data class SearchCollectionItem(
    val id: String = "",
    val title: String = "",
    val slug: String? = null,
    val description: String? = null,
    val movieCount: Int = 0
)

@Serializable
data class SearchResultData(
    val query: String = "",
    val movies: SearchMoviesPage = SearchMoviesPage(),
    val collections: List<SearchCollectionItem> = emptyList()
)

