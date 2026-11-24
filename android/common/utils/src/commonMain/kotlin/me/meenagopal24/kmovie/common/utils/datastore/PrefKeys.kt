package me.meenagopal24.kmovie.common.utils.datastore

import androidx.datastore.preferences.core.stringPreferencesKey

object PrefKeys {
    val currentUserKey = stringPreferencesKey("currentUser")
    val selectedLanguageKey = stringPreferencesKey("selectedLanguage")
}
