package me.meenagopal24.kmovie.feature.home.search

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.models.SearchGenreFilter
import me.meenagopal24.kmovie.domain.movie.models.SearchSuggestionItem
import me.meenagopal24.kmovie.domain.movie.usecase.GetSearchFiltersUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetSearchSuggestionsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.SearchMoviesUseCase

@Immutable
data class SearchUiState(
    val query: String = "",
    val selectedGenre: String? = null,
    val selectedIsPremium: Boolean? = null,
    val selectedSortBy: String = "relevance",
    val genres: List<SearchGenreFilter> = emptyList(),
    val suggestions: List<SearchSuggestionItem> = emptyList(),
    val showSuggestions: Boolean = false,
    val results: List<Movie> = emptyList(),
    val isLoading: Boolean = false,
    val isLoadingMore: Boolean = false,
    val hasMore: Boolean = false,
    val currentPage: Int = 1,
    val hasSearched: Boolean = false,
    val errorMessage: String? = null
)

class SearchViewModel(
    private val searchMoviesUseCase: SearchMoviesUseCase,
    private val getSearchSuggestionsUseCase: GetSearchSuggestionsUseCase,
    private val getSearchFiltersUseCase: GetSearchFiltersUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(SearchUiState())
    val uiState: StateFlow<SearchUiState> = _uiState.asStateFlow()

    private var searchJob: Job? = null
    private var suggestionJob: Job? = null
    private val pageSize = 20

    init {
        loadFilters()
        executeSearch(page = 1)
    }

    private fun loadFilters() {
        viewModelScope.launch {
            getSearchFiltersUseCase().collect { result ->
                if (result is ResponseResult.Success) {
                    _uiState.update { it.copy(genres = result.data.genres) }
                }
            }
        }
    }

    fun onQueryChange(newQuery: String) {
        _uiState.update {
            it.copy(
                query = newQuery,
                showSuggestions = newQuery.trim().length >= 2
            )
        }

        suggestionJob?.cancel()
        if (newQuery.trim().length >= 2) {
            suggestionJob = viewModelScope.launch {
                delay(250)
                getSearchSuggestionsUseCase(newQuery.trim()).collect { result ->
                    if (result is ResponseResult.Success) {
                        _uiState.update { it.copy(suggestions = result.data.suggestions) }
                    }
                }
            }
        } else {
            _uiState.update { it.copy(suggestions = emptyList()) }
        }

        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            delay(380)
            executeSearch(page = 1)
        }
    }

    fun onSuggestionClick(suggestion: SearchSuggestionItem) {
        if (suggestion.type == "genre" && !suggestion.slug.isNullOrBlank()) {
            _uiState.update {
                it.copy(
                    selectedGenre = suggestion.slug,
                    showSuggestions = false
                )
            }
        } else {
            _uiState.update {
                it.copy(
                    query = suggestion.text,
                    showSuggestions = false
                )
            }
        }
        executeSearch(page = 1)
    }

    fun onSelectGenre(genreSlug: String?) {
        _uiState.update {
            it.copy(
                selectedGenre = if (it.selectedGenre == genreSlug) null else genreSlug,
                showSuggestions = false
            )
        }
        executeSearch(page = 1)
    }

    fun onSelectPremiumFilter(isPremium: Boolean?) {
        _uiState.update {
            it.copy(
                selectedIsPremium = isPremium,
                showSuggestions = false
            )
        }
        executeSearch(page = 1)
    }

    fun onSelectSort(sortBy: String) {
        _uiState.update {
            it.copy(
                selectedSortBy = sortBy,
                showSuggestions = false
            )
        }
        executeSearch(page = 1)
    }

    fun submitSearch() {
        _uiState.update { it.copy(showSuggestions = false) }
        executeSearch(page = 1)
    }

    fun clearQuery() {
        _uiState.update {
            it.copy(
                query = "",
                suggestions = emptyList(),
                showSuggestions = false
            )
        }
        executeSearch(page = 1)
    }

    fun loadNextPage() {
        val state = _uiState.value
        if (state.isLoading || state.isLoadingMore || !state.hasMore) return
        executeSearch(page = state.currentPage + 1)
    }

    fun retry() {
        executeSearch(page = 1)
    }

    private fun executeSearch(page: Int) {
        val state = _uiState.value
        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            searchMoviesUseCase(
                query = state.query.trim().ifEmpty { null },
                genre = state.selectedGenre,
                isPremium = state.selectedIsPremium,
                sortBy = state.selectedSortBy,
                page = page,
                limit = pageSize
            ).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update {
                            if (page == 1) it.copy(isLoading = true, errorMessage = null)
                            else it.copy(isLoadingMore = true, errorMessage = null)
                        }
                    }

                    is ResponseResult.Success -> {
                        val pageData = result.data.movies
                        val fetched = pageData.items
                        _uiState.update { current ->
                            val merged = if (page == 1) fetched else (current.results + fetched).distinctBy { it.id }
                            current.copy(
                                results = merged,
                                isLoading = false,
                                isLoadingMore = false,
                                hasMore = page < pageData.totalPages,
                                currentPage = page,
                                hasSearched = true,
                                errorMessage = null
                            )
                        }
                    }

                    is ResponseResult.Error -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isLoadingMore = false,
                                errorMessage = result.message.ifBlank { null }
                            )
                        }
                    }

                    is ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isLoadingMore = false,
                                errorMessage = ""
                            )
                        }
                    }
                }
            }
        }
    }
}

