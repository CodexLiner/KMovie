package me.meenagopal24.kmovie.feature.home.person

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.PersonDetailsData
import me.meenagopal24.kmovie.domain.movie.usecase.GetPersonDetailsUseCase

@Immutable
data class PersonDetailsUiState(
    val data: PersonDetailsData? = null,
    val isLoading: Boolean = true,
    val errorMessage: String? = null
)

class PersonDetailsViewModel(
    private val getPersonDetailsUseCase: GetPersonDetailsUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(PersonDetailsUiState())
    val uiState: StateFlow<PersonDetailsUiState> = _uiState.asStateFlow()

    fun load(personId: String) {
        viewModelScope.launch {
            getPersonDetailsUseCase(personId).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
                    }
                    is ResponseResult.Success -> {
                        _uiState.update {
                            it.copy(
                                data = result.data,
                                isLoading = false,
                                errorMessage = null
                            )
                        }
                    }
                    is ResponseResult.Error -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                errorMessage = result.message.ifBlank { null }
                            )
                        }
                    }
                    is ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(isLoading = false, errorMessage = "")
                        }
                    }
                }
            }
        }
    }
}
