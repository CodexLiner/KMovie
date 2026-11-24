package me.meenagopal24.kmovie.data

import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.data.remote.MovieRemoteDataSource
import me.meenagopal24.kmovie.data.repository.MovieRepositoryImpl
import me.meenagopal24.kmovie.domain.repository.MovieRepository
import org.koin.dsl.module

val movieDataModule = module {
    single { KMovieNetwork.ktorClient }
    single { MovieRemoteDataSource(get()) }
    single<MovieRepository> { MovieRepositoryImpl(get()) }
}
