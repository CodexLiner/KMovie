package me.meenagopal24.kmovie.domain.config.models

import kotlinx.serialization.Serializable
import me.meenagopal24.kmovie.domain.movie.models.AdConfigData

@Serializable
data class AppVersionConfig(
    val minSupportedVersion: String? = null,
    val latestVersion: String? = null,
    val forceUpdate: Boolean = false,
    val updateMessage: String? = null,
    val storeUrl: String? = null
)

@Serializable
data class BufferConfig(
    val minBufferMs: Long? = null,
    val maxBufferMs: Long? = null,
    val bufferForPlaybackMs: Long? = null,
    val bufferForPlaybackAfterRebufferMs: Long? = null
)

@Serializable
data class PlaybackConfig(
    val supportedQualities: List<String> = emptyList(),
    val defaultQuality: String? = null,
    val heartbeatIntervalSeconds: Int? = null,
    val bufferConfig: BufferConfig? = null
)

@Serializable
data class FeatureFlagsConfig(
    val downloadsEnabled: Boolean = false,
    val pipEnabled: Boolean = false,
    val backgroundPlaybackEnabled: Boolean = false,
    val subtitlesEnabled: Boolean = false,
    val offlineModeEnabled: Boolean = false,
    val socialSharingEnabled: Boolean = false
)

@Serializable
data class SupportedLanguageItem(
    val code: String = "",
    val name: String = ""
)

@Serializable
data class LocalizationConfig(
    val defaultLanguage: String? = null,
    val supportedLanguages: List<SupportedLanguageItem> = emptyList()
)

@Serializable
data class GenreItem(
    val id: Long = 0,
    val name: String = "",
    val slug: String = "",
    val movie_count: String? = null
)

@Serializable
data class CategoryItem(
    val id: Long = 0,
    val name: String = "",
    val slug: String = "",
    val description: String? = null
)

@Serializable
data class ContentCatalogData(
    val genres: List<GenreItem> = emptyList(),
    val categories: List<CategoryItem> = emptyList()
)

@Serializable
data class LanguageFilterItem(
    val code: String = "",
    val count: Int = 0
)

@Serializable
data class YearRangeData(
    val min: Int? = null,
    val max: Int? = null
)

@Serializable
data class ContentTypeOption(
    val label: String = "",
    val value: String = ""
)

@Serializable
data class SortOption(
    val label: String = "",
    val value: String = ""
)

@Serializable
data class SearchFiltersData(
    val genres: List<GenreItem> = emptyList(),
    val categories: List<CategoryItem> = emptyList(),
    val languages: List<LanguageFilterItem> = emptyList(),
    val yearRange: YearRangeData? = null,
    val contentTypes: List<ContentTypeOption> = emptyList(),
    val sortOptions: List<SortOption> = emptyList()
)

@Serializable
data class MaintenanceConfig(
    val inMaintenance: Boolean = false,
    val title: String? = null,
    val message: String? = null
)

@Serializable
data class AppConfigData(
    val app: AppVersionConfig? = null,
    val playback: PlaybackConfig? = null,
    val features: FeatureFlagsConfig? = null,
    val localization: LocalizationConfig? = null,
    val contentCatalog: ContentCatalogData? = null,
    val searchFilters: SearchFiltersData? = null,
    val ads: AdConfigData? = null,
    val maintenance: MaintenanceConfig? = null
)
