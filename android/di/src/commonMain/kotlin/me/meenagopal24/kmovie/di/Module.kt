package me.meenagopal24.kmovie.di

import me.meenagopal24.kmovie.common.utils.utilsModule
import me.meenagopal24.kmovie.data.auth.authDataModule
import me.meenagopal24.kmovie.data.config.configDataModule
import me.meenagopal24.kmovie.data.movie.movieDataModule
import me.meenagopal24.kmovie.domain.auth.authDomainModule
import me.meenagopal24.kmovie.domain.config.configDomainModule
import me.meenagopal24.kmovie.domain.movie.movieDomainModule
import me.meenagopal24.kmovie.feature.auth.authModule
import me.meenagopal24.kmovie.feature.home.homeModule
import me.meenagopal24.kmovie.feature.player.playerModule
import org.koin.core.context.startKoin
import org.koin.dsl.KoinAppDeclaration

val appModule = listOf(
    utilsModule,
    configDomainModule,
    configDataModule,
    movieDomainModule,
    movieDataModule,
    authDomainModule,
    authDataModule,
    homeModule,
    playerModule,
    authModule
)

fun initKoin(
    additionalModules: List<org.koin.core.module.Module> = emptyList(),
    appDeclaration: KoinAppDeclaration = {}
) {
    runCatching {
        startKoin {
            appDeclaration()
            modules(appModule + additionalModules)
        }
    }
}
