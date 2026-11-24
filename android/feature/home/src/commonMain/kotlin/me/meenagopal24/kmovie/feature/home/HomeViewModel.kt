package me.meenagopal24.kmovie.feature.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase

class HomeViewModel(
    private val getHomeFeedUseCase: GetHomeFeedUseCase
) : ViewModel() {

    private val _homeFeedState = MutableStateFlow<ResponseResult<HomeData>>(ResponseResult.Loading)
    val homeFeedState: StateFlow<ResponseResult<HomeData>> = _homeFeedState.asStateFlow()

    init {
        loadHomeFeed()
    }

    fun loadHomeFeed() {
        viewModelScope.launch {
            getHomeFeedUseCase().collect { result ->
                _homeFeedState.value = result
            }
        }
    }
}
