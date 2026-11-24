package me.meenagopal24.kmovie

import android.app.Application
import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.di.initKoin
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository
import me.meenagopal24.kmovie.domain.store.SessionManager
import me.meenagopal24.kmovie.network.TokenRefreshHandlerImpl
import org.koin.android.ext.android.get
import org.koin.android.ext.koin.androidContext

class KMovieApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        me.meenagopal24.kmovie.common.utils.UtilsApp.init(this)

        initKoin(
            appDeclaration = {
                androidContext(this@KMovieApplication)
            }
        )

        val sessionManager: SessionManager = get()
        val authRepository: AuthRepository = get()
        Initializer.initNetwork(sessionManager)
        KMovieNetwork.tokenRefreshHandler = TokenRefreshHandlerImpl(sessionManager, authRepository)
    }
}
