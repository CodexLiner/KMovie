package me.meenagopal24.kmovie.feature.auth

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.DeviceInfo
import me.meenagopal24.kmovie.domain.auth.usecase.GetDevicesUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.RemoveDeviceUseCase

@Immutable
data class ActiveDevicesUiState(
    val devices: List<DeviceInfo> = emptyList(),
    val isLoading: Boolean = true,
    val errorMessage: String? = null
)

class ActiveDevicesViewModel(
    private val getDevicesUseCase: GetDevicesUseCase,
    private val removeDeviceUseCase: RemoveDeviceUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(ActiveDevicesUiState())
    val uiState: StateFlow<ActiveDevicesUiState> = _uiState.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            getDevicesUseCase().collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
                    }
                    is ResponseResult.Success -> {
                        _uiState.update {
                            it.copy(
                                devices = result.data,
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

    fun removeDevice(deviceId: String) {
        _uiState.update { state ->
            state.copy(devices = state.devices.filterNot { it.deviceId == deviceId })
        }
        viewModelScope.launch {
            removeDeviceUseCase(deviceId).collect { }
        }
    }
}
