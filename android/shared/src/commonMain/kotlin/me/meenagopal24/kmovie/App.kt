package me.meenagopal24.kmovie

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.navigation.compose.rememberNavController
import me.meenagopal24.kmovie.core.navigation.NavigationHost

@Composable
fun App() {
    MaterialTheme {
        val navController = rememberNavController()
        NavigationHost(navController = navController)
    }
}
