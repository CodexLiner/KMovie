package me.meenagopal24.kmovie

import android.app.Application
import me.meenagopal24.kmovie.di.initKoin
import org.koin.android.ext.koin.androidContext

class KMovieApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        initKoin(
            appDeclaration = {
                androidContext(this@KMovieApplication)
            }
        )
    }
}
