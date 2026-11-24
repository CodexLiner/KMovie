package me.meenagopal24.kmovie.domain.store

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import me.meenagopal24.kmovie.common.utils.datastore.PrefKeys
import me.meenagopal24.kmovie.common.utils.datastore.addPreference
import me.meenagopal24.kmovie.common.utils.datastore.clearAllPreference
import me.meenagopal24.kmovie.common.utils.datastore.getFirstPreference
import me.meenagopal24.kmovie.domain.store.models.UserSession

class SessionManager {
    private val _userSession = MutableStateFlow<UserSession?>(null)
    val userSession: StateFlow<UserSession?> = _userSession.asStateFlow()

    private val _language = MutableStateFlow("en")
    val language: StateFlow<String> = _language.asStateFlow()

    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    suspend fun getUser(): UserSession? {
        val currentInMemory = _userSession.value
        if (currentInMemory != null) return currentInMemory

        val userStr = getFirstPreference(PrefKeys.currentUserKey, "")
        if (userStr.isNotEmpty()) {
            return runCatching {
                json.decodeFromString<UserSession>(userStr)
            }.getOrNull()?.also {
                _userSession.value = it
            }
        }
        return null
    }

    suspend fun saveUser(userSession: UserSession) {
        _userSession.value = userSession
        setLoginSkipped(false)
        runCatching {
            val jsonStr = json.encodeToString(userSession)
            addPreference(PrefKeys.currentUserKey, jsonStr)
        }
    }

    suspend fun isLoginSkipped(): Boolean {
        return getFirstPreference(PrefKeys.isLoginSkippedKey, false)
    }

    suspend fun setLoginSkipped(skipped: Boolean) {
        addPreference(PrefKeys.isLoginSkippedKey, skipped)
    }

    suspend fun getLanguage(): String {
        val langStr = getFirstPreference(PrefKeys.selectedLanguageKey, "en")
        _language.value = langStr
        return langStr
    }

    suspend fun saveLanguage(lang: String) {
        _language.value = lang
        addPreference(PrefKeys.selectedLanguageKey, lang)
    }

    suspend fun logout() {
        _userSession.value = null
        clearAllPreference()
    }
}
