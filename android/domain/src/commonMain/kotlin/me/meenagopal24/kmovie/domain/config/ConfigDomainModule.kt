package me.meenagopal24.kmovie.domain.config

import me.meenagopal24.kmovie.domain.config.usecase.GetAppConfigUseCase
import org.koin.dsl.module

val configDomainModule = module {
    factory { GetAppConfigUseCase(get()) }
}
