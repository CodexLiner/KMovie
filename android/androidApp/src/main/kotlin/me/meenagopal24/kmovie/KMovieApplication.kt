package me.meenagopal24.kmovie

import android.app.Application
import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.core.network.utils.mapHttpError
import me.meenagopal24.kmovie.di.initKoin
import me.meenagopal24.kmovie.network.TokenRefreshHandlerImpl
import org.koin.android.ext.koin.androidContext

class KMovieApplication : Application() {
    override fun onCreate() {
        super.onCreate()

        initNetwork()

        initKoin(
            appDeclaration = {
                androidContext(this@KMovieApplication)
            }
        )
    }

    private fun initNetwork() {
        NetworkClientConfig.baseUrl = "https://api.themoviedb.org/3"
        KMovieNetwork.tokenRefreshHandler = TokenRefreshHandlerImpl()
        KMovieNetwork.httpCodeMapper { code ->
            code.mapHttpError()
        }
    }
}
