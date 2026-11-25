package me.meenagopal24.kmovie.feature.home.seeall

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.usecase.GetSectionItemsUseCase

@Immutable
data class SectionSeeAllUiState(
    val title: String = "",
    val sectionType: String = "",
    val items: List<Movie> = emptyList(),
    val isLoading: Boolean = true,
    val isLoadingMore: Boolean = false,
    val hasMore: Boolean = false,
    val currentPage: Int = 1,
    val errorMessage: String? = null
)

class SectionSeeAllViewModel(
    private val getSectionItemsUseCase: GetSectionItemsUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(SectionSeeAllUiState())
    val uiState: StateFlow<SectionSeeAllUiState> = _uiState.asStateFlow()

    private var sectionId: String = ""
    private var fetchJob: Job? = null

    fun init(sectionId: String, title: String) {
        if (this.sectionId == sectionId && _uiState.value.items.isNotEmpty()) return
        this.sectionId = sectionId
        _uiState.update { it.copy(title = title, items = emptyList(), currentPage = 1, hasMore = false) }
        loadPage(page = 1)
    }

    fun loadNextPage() {
        val state = _uiState.value
        if (state.isLoading || state.isLoadingMore || !state.hasMore || sectionId.isBlank()) return
        loadPage(page = state.currentPage + 1)
    }

    fun retry() {
        if (sectionId.isBlank()) return
        loadPage(page = 1)
    }

    private fun loadPage(page: Int) {
        fetchJob?.cancel()
        fetchJob = viewModelScope.launch {
            getSectionItemsUseCase(sectionId = sectionId, page = page, limit = 20).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update {
                            if (page == 1) it.copy(isLoading = true, errorMessage = null)
                            else it.copy(isLoadingMore = true, errorMessage = null)
                        }
                    }

                    is ResponseResult.Success -> {
                        val section = result.data
                        _uiState.update { current ->
                            val merged = if (page == 1) {
                                section.items
                            } else {
                                (current.items + section.items).distinctBy { it.id }
                            }
                            current.copy(
                                title = current.title.ifEmpty { section.title },
                                sectionType = section.type.orEmpty(),
                                items = merged,
                                isLoading = false,
                                isLoadingMore = false,
                                hasMore = section.hasMore,
                                currentPage = page,
                                errorMessage = null
                            )
                        }
                    }

                    is ResponseResult.Error -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isLoadingMore = false,
                                errorMessage = result.message.ifEmpty { "Failed to load items" }
                            )
                        }
                    }

                    ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isLoadingMore = false,
                                errorMessage = "Network error. Please try again."
                            )
                        }
                    }
                }
            }
        }
    }
}

