package me.meenagopal24.kmovie

interface Platform {
    val name: String
}

expect fun getPlatform(): Platform