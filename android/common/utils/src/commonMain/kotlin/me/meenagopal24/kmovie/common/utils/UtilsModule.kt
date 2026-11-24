package me.meenagopal24.kmovie.common.utils

import org.koin.dsl.module

val utilsModule = module {
    single { GlobalUiManager() }
}
