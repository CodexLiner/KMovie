package me.meenagopal24.kmovie.feature.auth

import me.meenagopal24.kmovie.core.navigation.KMovieNavigation
import me.meenagopal24.kmovie.feature.auth.graph.AuthNavigationGraph
import me.meenagopal24.kmovie.ui.GlobalAuthViewModel
import org.koin.core.module.dsl.bind
import org.koin.core.module.dsl.singleOf
import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.module

val authModule = module {
    viewModelOf(::SplashViewModel)
    viewModelOf(::LoginViewModel)
    viewModelOf(::RegisterViewModel)
    viewModelOf(::ProfileViewModel)
    viewModelOf(::ActiveDevicesViewModel)
    viewModelOf(::GlobalAuthViewModel)
    singleOf(::AuthNavigationGraph) { bind<KMovieNavigation>() }
}
