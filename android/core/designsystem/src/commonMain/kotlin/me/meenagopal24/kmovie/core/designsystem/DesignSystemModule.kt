package me.meenagopal24.kmovie.core.designsystem

import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.module

val designSystemModule = module {
    viewModelOf(::GlobalAuthViewModel)
}
