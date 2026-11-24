package me.meenagopal24.kmovie.data.auth

import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository
import org.koin.dsl.module

val authDataModule = module {
    single<AuthRemoteDataSource> { AuthRemoteDataSourceImpl(get()) }
    single<AuthRepository> { AuthRepositoryImpl(get(), get()) }
}
