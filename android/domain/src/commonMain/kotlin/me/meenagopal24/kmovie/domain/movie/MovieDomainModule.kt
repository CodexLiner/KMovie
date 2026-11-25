package me.meenagopal24.kmovie.domain.movie

import me.meenagopal24.kmovie.domain.movie.usecase.AddToWatchlistUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.CheckWatchlistStatusUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.CreatePlaybackSessionUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetCollectionMoviesUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetSearchFiltersUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetSearchSuggestionsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetSectionItemsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetWatchlistUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.LikeMovieUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.RemoveFromWatchlistUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.SearchMoviesUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.SendPlaybackHeartbeatUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.StopPlaybackSessionUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.UnlikeMovieUseCase
import me.meenagopal24.kmovie.domain.store.SessionManager
import org.koin.dsl.module

val movieDomainModule = module {
    single { SessionManager() }
    factory { GetHomeFeedUseCase(get()) }
    factory { GetSectionItemsUseCase(get()) }
    factory { GetCollectionMoviesUseCase(get()) }
    factory { SearchMoviesUseCase(get()) }
    factory { GetSearchSuggestionsUseCase(get()) }
    factory { GetSearchFiltersUseCase(get()) }
    factory { GetWatchlistUseCase(get()) }
    factory { GetMovieDetailsUseCase(get()) }
    factory { CreatePlaybackSessionUseCase(get()) }
    factory { SendPlaybackHeartbeatUseCase(get()) }
    factory { StopPlaybackSessionUseCase(get()) }
    factory { CheckWatchlistStatusUseCase(get()) }
    factory { AddToWatchlistUseCase(get()) }
    factory { RemoveFromWatchlistUseCase(get()) }
    factory { LikeMovieUseCase(get()) }
    factory { UnlikeMovieUseCase(get()) }
}
