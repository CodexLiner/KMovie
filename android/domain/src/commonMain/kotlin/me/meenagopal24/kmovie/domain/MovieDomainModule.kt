package me.meenagopal24.kmovie.domain

import me.meenagopal24.kmovie.domain.usecase.GetPopularMoviesUseCase
import org.koin.dsl.module

val movieDomainModule = module {
    factory { GetPopularMoviesUseCase(get()) }
}
