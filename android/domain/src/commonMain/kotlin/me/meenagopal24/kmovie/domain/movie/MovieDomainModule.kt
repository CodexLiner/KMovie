package me.meenagopal24.kmovie.domain.movie

import me.meenagopal24.kmovie.domain.movie.usecase.AddToWatchlistUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.CheckWatchlistStatusUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.ClearWatchHistoryUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.CreatePlaybackSessionUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetCollectionMoviesUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetGenreMoviesUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetPersonDetailsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetSearchFiltersUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetSearchSuggestionsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetSectionItemsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetWatchHistoryUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetWatchlistUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.LikeMovieUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.RemoveFromContinueWatchingUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.RemoveFromWatchHistoryUseCase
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
    factory { GetPersonDetailsUseCase(get()) }
    factory { GetGenreMoviesUseCase(get()) }
    factory { GetWatchHistoryUseCase(get()) }
    factory { RemoveFromWatchHistoryUseCase(get()) }
    factory { ClearWatchHistoryUseCase(get()) }
    factory { RemoveFromContinueWatchingUseCase(get()) }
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
