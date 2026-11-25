package me.meenagopal24.kmovie.data.config

import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.domain.config.repository.ConfigRepository
import org.koin.dsl.module

val configDataModule = module {
    single<ConfigRemoteDataSource> { ConfigRemoteDataSourceImpl(KMovieNetwork.ktorClient) }
    single<ConfigRepository> { ConfigRepositoryImpl(get()) }
}
