package me.meenagopal24.kmovie.common.utils.datastore

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.flow.map
import okio.Path.Companion.toPath

internal const val DATA_STORE_FILE_NAME = "kmovie_prefs.preferences_pb"

expect fun dataStore(): DataStore<Preferences>

fun createDataStore(
    producePath: String,
): DataStore<Preferences> {
    return PreferenceDataStoreFactory.createWithPath(
        corruptionHandler = null,
        migrations = emptyList(),
        produceFile = { producePath.toPath() }
    )
}

private val dataSource: DataStore<Preferences> by lazy { dataStore() }

suspend fun <T> getFirstPreference(key: Preferences.Key<T>, defaultValue: T): T =
    dataSource.data.firstOrNull()?.get(key) ?: defaultValue

fun <T> getPreference(key: Preferences.Key<T>, defaultValue: T): Flow<T> =
    dataSource.data.map {
        it[key] ?: defaultValue
    }

suspend fun <T> addPreference(key: Preferences.Key<T>, value: T) = dataSource.edit { preferences ->
    preferences[key] = value
}

suspend fun <T> removePreference(key: Preferences.Key<T>) = dataSource.edit { preferences ->
    preferences.remove(key)
}

suspend fun clearAllPreference() = dataSource.edit { preferences ->
    preferences.clear()
}
