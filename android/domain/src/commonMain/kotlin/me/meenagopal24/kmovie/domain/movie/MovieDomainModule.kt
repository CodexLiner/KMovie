package me.meenagopal24.kmovie.domain.movie

import me.meenagopal24.kmovie.domain.movie.usecase.CreatePlaybackSessionUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetHomeFeedUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.GetMovieDetailsUseCase
import me.meenagopal24.kmovie.domain.movie.usecase.SendPlaybackHeartbeatUseCase
import me.meenagopal24.kmovie.domain.store.SessionManager
import org.koin.dsl.module

val movieDomainModule = module {
    single { SessionManager() }
    factory { GetHomeFeedUseCase(get()) }
    factory { GetMovieDetailsUseCase(get()) }
    factory { CreatePlaybackSessionUseCase(get()) }
    factory { SendPlaybackHeartbeatUseCase(get()) }
}
