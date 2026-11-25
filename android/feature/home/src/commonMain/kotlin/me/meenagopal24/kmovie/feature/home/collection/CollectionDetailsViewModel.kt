package me.meenagopal24.kmovie.feature.home.collection

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.usecase.GetCollectionMoviesUseCase

data class CollectionDetailsUiState(
    val collectionId: String = "",
    val title: String = "",
    val items: List<Movie> = emptyList(),
    val isLoading: Boolean = true,
    val isLoadingMore: Boolean = false,
    val hasMore: Boolean = true,
    val currentPage: Int = 1,
    val errorMessage: String? = null
)

class CollectionDetailsViewModel(
    private val getCollectionMoviesUseCase: GetCollectionMoviesUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(CollectionDetailsUiState())
    val uiState: StateFlow<CollectionDetailsUiState> = _uiState.asStateFlow()

    private val pageSize = 20

    fun init(collectionId: String, title: String) {
        if (_uiState.value.collectionId == collectionId && _uiState.value.items.isNotEmpty()) {
            return
        }
        _uiState.update {
            CollectionDetailsUiState(
                collectionId = collectionId,
                title = title,
                isLoading = true
            )
        }
        loadPage(page = 1, isInitial = true)
    }

    fun loadNextPage() {
        val state = _uiState.value
        if (state.isLoading || state.isLoadingMore || !state.hasMore || state.collectionId.isBlank()) {
            return
        }
        loadPage(page = state.currentPage + 1, isInitial = false)
    }

    fun retry() {
        val state = _uiState.value
        if (state.collectionId.isBlank()) return
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        loadPage(page = 1, isInitial = true)
    }

    private fun loadPage(page: Int, isInitial: Boolean) {
        val collectionId = _uiState.value.collectionId
        if (collectionId.isBlank()) return

        viewModelScope.launch {
            getCollectionMoviesUseCase(collectionId = collectionId, page = page, limit = pageSize).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update {
                            if (isInitial) it.copy(isLoading = true, errorMessage = null)
                            else it.copy(isLoadingMore = true)
                        }
                    }

                    is ResponseResult.Success -> {
                        val fetched = result.data.orEmpty()
                        _uiState.update { state ->
                            val combined = if (isInitial) fetched else (state.items + fetched).distinctBy { it.id }
                            state.copy(
                                items = combined,
                                isLoading = false,
                                isLoadingMore = false,
                                hasMore = fetched.size >= pageSize,
                                currentPage = page,
                                errorMessage = null
                            )
                        }
                    }

                    is ResponseResult.Error -> {
                        _uiState.update { state ->
                            state.copy(
                                isLoading = false,
                                isLoadingMore = false,
                                errorMessage = if (state.items.isEmpty()) {
                                    result.message.ifBlank { "Failed to load collection" }
                                } else null
                            )
                        }
                    }

                    is ResponseResult.NetworkError -> {
                        _uiState.update { state ->
                            state.copy(
                                isLoading = false,
                                isLoadingMore = false,
                                errorMessage = if (state.items.isEmpty()) {
                                    "Network error. Please check your connection."
                                } else null
                            )
                        }
                    }
                }
            }
        }
    }
}
