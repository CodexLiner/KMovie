package me.meenagopal24.kmovie.data.movie

import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository
import org.koin.dsl.module

val movieDataModule = module {
    single { KMovieNetwork.ktorClient }
    single<MovieRemoteDataSource> { MovieRemoteDataSourceImpl(get()) }
    single<MovieRepository> { MovieRepositoryImpl(get()) }
}
