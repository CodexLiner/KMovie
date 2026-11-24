package me.meenagopal24.kmovie.common.utils

import android.content.Context

object UtilsApp {
    private var _applicationContext: Context? = null
    val applicationContext: Context
        get() = _applicationContext ?: error("UtilsApp applicationContext is not initialized")

    fun init(context: Context) {
        _applicationContext = context.applicationContext
    }
}
