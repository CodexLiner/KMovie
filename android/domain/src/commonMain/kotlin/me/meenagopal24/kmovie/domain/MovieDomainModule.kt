package me.meenagopal24.kmovie.domain

import me.meenagopal24.kmovie.domain.model.SessionManager
import me.meenagopal24.kmovie.domain.usecase.GetFeaturedMoviesUseCase
import me.meenagopal24.kmovie.domain.usecase.GetHomeFeedUseCase
import me.meenagopal24.kmovie.domain.usecase.GetMovieDetailsUseCase
import me.meenagopal24.kmovie.domain.usecase.GetPopularMoviesUseCase
import me.meenagopal24.kmovie.domain.usecase.GetTrendingMoviesUseCase
import org.koin.dsl.module

val movieDomainModule = module {
    single { SessionManager() }
    factory { GetHomeFeedUseCase(get()) }
    factory { GetPopularMoviesUseCase(get()) }
    factory { GetFeaturedMoviesUseCase(get()) }
    factory { GetTrendingMoviesUseCase(get()) }
    factory { GetMovieDetailsUseCase(get()) }
}
