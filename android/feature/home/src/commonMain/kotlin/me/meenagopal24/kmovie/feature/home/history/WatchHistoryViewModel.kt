package me.meenagopal24.kmovie.feature.home.history

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.usecase.ClearWatchHistoryUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetWatchHistoryUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.RemoveFromWatchHistoryUseCase

@Immutable
data class WatchHistoryUiState(
    val items: List<Movie> = emptyList(),
    val isLoading: Boolean = true,
    val isLoadingMore: Boolean = false,
    val hasMore: Boolean = false,
    val currentPage: Int = 1,
    val errorMessage: String? = null,
    val isClearing: Boolean = false
)

class WatchHistoryViewModel(
    private val getWatchHistoryUseCase: GetWatchHistoryUseCase,
    private val removeFromWatchHistoryUseCase: RemoveFromWatchHistoryUseCase,
    private val clearWatchHistoryUseCase: ClearWatchHistoryUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(WatchHistoryUiState())
    val uiState: StateFlow<WatchHistoryUiState> = _uiState.asStateFlow()

    private val pageSize = 20

    init {
        refresh()
    }

    fun refresh() {
        loadPage(page = 1)
    }

    fun loadNextPage() {
        val state = _uiState.value
        if (state.isLoading || state.isLoadingMore || !state.hasMore) return
        loadPage(page = state.currentPage + 1)
    }

    fun removeItem(movieId: String) {
        _uiState.update { state ->
            state.copy(items = state.items.filterNot { it.id == movieId })
        }
        viewModelScope.launch {
            removeFromWatchHistoryUseCase(movieId).collect { }
        }
    }

    fun clearAll() {
        _uiState.update { it.copy(isClearing = true) }
        viewModelScope.launch {
            clearWatchHistoryUseCase().collect { result ->
                when (result) {
                    is ResponseResult.Success -> {
                        _uiState.update { it.copy(items = emptyList(), isClearing = false, hasMore = false) }
                    }
                    is ResponseResult.Error, is ResponseResult.NetworkError -> {
                        _uiState.update { it.copy(isClearing = false) }
                    }
                    else -> {}
                }
            }
        }
    }

    private fun loadPage(page: Int) {
        viewModelScope.launch {
            getWatchHistoryUseCase(page = page, limit = pageSize).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update {
                            if (page == 1) it.copy(isLoading = true, errorMessage = null)
                            else it.copy(isLoadingMore = true, errorMessage = null)
                        }
                    }
                    is ResponseResult.Success -> {
                        val fetched = result.data
                        _uiState.update { current ->
                            val merged = if (page == 1) fetched else (current.items + fetched).distinctBy { it.id }
                            current.copy(
                                items = merged,
                                isLoading = false,
                                isLoadingMore = false,
                                hasMore = fetched.size >= pageSize,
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
                                errorMessage = result.message.ifBlank { null }
                            )
                        }
                    }
                    is ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(isLoading = false, isLoadingMore = false, errorMessage = "")
                        }
                    }
                }
            }
        }
    }
}
