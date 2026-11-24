package me.meenagopal24.kmovie.domain.auth

import me.meenagopal24.kmovie.domain.auth.usecase.GetUserProfileUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.LoginUseCase
import org.koin.dsl.module

val authDomainModule = module {
    factory { LoginUseCase(get()) }
    factory { GetUserProfileUseCase(get()) }
}
