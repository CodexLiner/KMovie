import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.kotlinMultiplatform)
    alias(libs.plugins.androidMultiplatformLibrary)
}

kotlin {
    listOf(
        iosArm64(),
        iosSimulatorArm64()
    ).forEach { iosTarget ->
        iosTarget.binaries.framework {
            baseName = "Di"
            isStatic = true
        }
    }
    android {
        namespace = "me.meenagopal24.kmovie.di"
        compileSdk = libs.versions.android.compileSdk.get().toInt()
        minSdk = libs.versions.android.minSdk.get().toInt()
        compilerOptions {
            jvmTarget = JvmTarget.JVM_11
        }
    }
    sourceSets {
        commonMain.dependencies {
            api(project(":common:utils"))
            api(project(":core:network"))
            api(project(":core:navigation"))
            api(project(":domain"))
            api(project(":data"))
            api(project(":feature:home"))
            api(project(":feature:player"))
            api(project(":feature:auth"))
            api(libs.koinCore)
        }
    }
}
