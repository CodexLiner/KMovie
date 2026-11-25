package me.meenagopal24.kmovie.domain.auth

import me.meenagopal24.kmovie.domain.auth.usecase.GetUserProfileUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.LoginUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.LogoutUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.RegisterUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.UpdateProfileUseCase
import org.koin.dsl.module

val authDomainModule = module {
    factory { LoginUseCase(get()) }
    factory { RegisterUseCase(get()) }
    factory { LogoutUseCase(get()) }
    factory { GetUserProfileUseCase(get()) }
    factory { UpdateProfileUseCase(get()) }
}
