package me.meenagopal24.kmovie.common.utils.datastore

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import me.meenagopal24.kmovie.common.utils.UtilsApp

actual fun dataStore(): DataStore<Preferences> {
    return createDataStore(
        producePath = UtilsApp.applicationContext.filesDir?.resolve(
            DATA_STORE_FILE_NAME
        )?.absolutePath.orEmpty()
    )
}
