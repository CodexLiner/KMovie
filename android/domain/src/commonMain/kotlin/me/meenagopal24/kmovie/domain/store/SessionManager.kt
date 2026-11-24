package me.meenagopal24.kmovie.domain.store

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import me.meenagopal24.kmovie.domain.store.models.UserSession

class SessionManager {
    private val _userSession = MutableStateFlow<UserSession?>(null)
    val userSession: StateFlow<UserSession?> = _userSession.asStateFlow()

    private val _language = MutableStateFlow("en")
    val language: StateFlow<String> = _language.asStateFlow()

    suspend fun getUser(): UserSession? {
        return _userSession.value
    }

    suspend fun saveUser(userSession: UserSession) {
        _userSession.value = userSession
    }

    suspend fun getLanguage(): String {
        return _language.value
    }

    suspend fun saveLanguage(lang: String) {
        _language.value = lang
    }

    suspend fun logout() {
        _userSession.value = null
    }
}
