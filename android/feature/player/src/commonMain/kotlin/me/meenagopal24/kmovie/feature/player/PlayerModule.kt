package me.meenagopal24.kmovie.feature.player

import me.meenagopal24.kmovie.core.navigation.KMovieNavigation
import me.meenagopal24.kmovie.feature.player.graph.PlayerNavigationGraph
import org.koin.core.module.dsl.bind
import org.koin.core.module.dsl.singleOf
import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.module

val playerModule = module {
    viewModelOf(::PlayerViewModel)
    singleOf(::PlayerNavigationGraph) { bind<KMovieNavigation>() }
}
