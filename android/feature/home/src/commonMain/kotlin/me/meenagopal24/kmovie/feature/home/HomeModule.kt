package me.meenagopal24.kmovie.feature.home

import me.meenagopal24.kmovie.core.navigation.KMovieNavigation
import me.meenagopal24.kmovie.feature.home.collection.CollectionDetailsViewModel
import me.meenagopal24.kmovie.feature.home.details.MovieDetailsViewModel
import me.meenagopal24.kmovie.feature.home.feed.HomeViewModel
import me.meenagopal24.kmovie.feature.home.genre.GenreBrowseViewModel
import me.meenagopal24.kmovie.feature.home.graph.HomeNavigationGraph
import me.meenagopal24.kmovie.feature.home.history.WatchHistoryViewModel
import me.meenagopal24.kmovie.feature.home.person.PersonDetailsViewModel
import me.meenagopal24.kmovie.feature.home.search.SearchViewModel
import me.meenagopal24.kmovie.feature.home.seeall.SectionSeeAllViewModel
import me.meenagopal24.kmovie.feature.home.watchlist.WatchlistViewModel
import org.koin.core.module.dsl.bind
import org.koin.core.module.dsl.singleOf
import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.module

val homeModule = module {
    viewModelOf(::HomeViewModel)
    viewModelOf(::MovieDetailsViewModel)
    viewModelOf(::SectionSeeAllViewModel)
    viewModelOf(::CollectionDetailsViewModel)
    viewModelOf(::SearchViewModel)
    viewModelOf(::WatchlistViewModel)
    viewModelOf(::PersonDetailsViewModel)
    viewModelOf(::WatchHistoryViewModel)
    viewModelOf(::GenreBrowseViewModel)
    singleOf(::HomeNavigationGraph) { bind<KMovieNavigation>() }
}
