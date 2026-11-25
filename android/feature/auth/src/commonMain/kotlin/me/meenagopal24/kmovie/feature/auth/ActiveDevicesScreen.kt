package me.meenagopal24.kmovie.feature.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Computer
import androidx.compose.material.icons.outlined.Devices
import androidx.compose.material.icons.outlined.PhoneAndroid
import androidx.compose.material.icons.outlined.Tv
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import me.meenagopal24.kmovie.common.utils.device.DeviceManager
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.domain.auth.models.DeviceInfo
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.active_devices_subtitle
import me.meenagopal24.kmovie.resources.active_devices_title
import me.meenagopal24.kmovie.resources.cancel
import me.meenagopal24.kmovie.resources.last_active_prefix
import me.meenagopal24.kmovie.resources.no_devices_found
import me.meenagopal24.kmovie.resources.retry
import me.meenagopal24.kmovie.resources.revoke_device
import me.meenagopal24.kmovie.resources.revoke_device_confirm_message
import me.meenagopal24.kmovie.resources.revoke_device_confirm_title
import me.meenagopal24.kmovie.resources.this_device_badge
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun ActiveDevicesScreen(
    onBackClick: () -> Unit,
    viewModel: ActiveDevicesViewModel = koinViewModel()
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val currentDeviceId = DeviceManager.getDeviceId()
    var deviceToRevoke by remember { mutableStateOf<DeviceInfo?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .navigationBarsPadding()
    ) {
        KMovieTopBar(
            title = stringResource(Res.string.active_devices_title),
            onBackClick = onBackClick,
            backgroundBrush = null,
            backgroundColor = MaterialTheme.colorScheme.background,
            contentColor = MaterialTheme.colorScheme.onBackground
        )

        PullToRefreshBox(
            isRefreshing = uiState.isLoading && uiState.devices.isNotEmpty(),
            onRefresh = { viewModel.refresh() },
            modifier = Modifier.fillMaxSize()
        ) {
            when {
                uiState.isLoading && uiState.devices.isEmpty() -> {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                    }
                }

                uiState.errorMessage != null && uiState.devices.isEmpty() -> {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(32.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = uiState.errorMessage.orEmpty(),
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center
                            )
                            Spacer(modifier = Modifier.height(16.dp))
                            Button(onClick = { viewModel.refresh() }) {
                                Text(stringResource(Res.string.retry))
                            }
                        }
                    }
                }

                uiState.devices.isEmpty() -> {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(32.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = stringResource(Res.string.no_devices_found),
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center
                        )
                    }
                }

                else -> {
                    val orderedDevices = remember(uiState.devices, currentDeviceId) {
                        uiState.devices.sortedByDescending { it.deviceId == currentDeviceId }
                    }

                    LazyColumn(
                        contentPadding = PaddingValues(vertical = 8.dp),
                        modifier = Modifier.fillMaxSize()
                    ) {
                        item {
                            Text(
                                text = stringResource(Res.string.active_devices_subtitle),
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(horizontal = 20.dp, vertical = 12.dp)
                            )
                        }

                        itemsIndexed(
                            items = orderedDevices,
                            key = { _, device -> device.deviceId.ifEmpty { device.id } }
                        ) { index, device ->
                            val isCurrent = device.deviceId == currentDeviceId
                            DeviceRow(
                                device = device,
                                isCurrentDevice = isCurrent,
                                onRevokeClick = { deviceToRevoke = device }
                            )
                            if (index < orderedDevices.lastIndex) {
                                HorizontalDivider(
                                    color = Color.White.copy(alpha = 0.08f),
                                    modifier = Modifier.padding(start = 60.dp, end = 20.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    deviceToRevoke?.let { target ->
        val displayName = target.deviceName.ifBlank { target.deviceType }
        AlertDialog(
            onDismissRequest = { deviceToRevoke = null },
            containerColor = MaterialTheme.colorScheme.surface,
            title = {
                Text(
                    text = stringResource(Res.string.revoke_device_confirm_title),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.onSurface
                )
            },
            text = {
                Text(
                    text = stringResource(Res.string.revoke_device_confirm_message, displayName),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.removeDevice(target.deviceId)
                        deviceToRevoke = null
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.error,
                        contentColor = MaterialTheme.colorScheme.onError
                    )
                ) {
                    Text(stringResource(Res.string.revoke_device))
                }
            },
            dismissButton = {
                TextButton(onClick = { deviceToRevoke = null }) {
                    Text(stringResource(Res.string.cancel))
                }
            }
        )
    }
}

@Composable
private fun DeviceRow(
    device: DeviceInfo,
    isCurrentDevice: Boolean,
    onRevokeClick: () -> Unit
) {
    val icon = when {
        device.deviceType.contains("TV", ignoreCase = true) -> Icons.Outlined.Tv
        device.deviceType.contains("WEB", ignoreCase = true) -> Icons.Outlined.Computer
        device.deviceType.contains("ANDROID", ignoreCase = true) ||
            device.deviceType.contains("IOS", ignoreCase = true) -> Icons.Outlined.PhoneAndroid
        else -> Icons.Outlined.Devices
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 16.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = if (isCurrentDevice) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(24.dp)
        )

        Spacer(modifier = Modifier.width(16.dp))

        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = device.deviceName.ifBlank { device.deviceType },
                style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            Spacer(modifier = Modifier.height(3.dp))

            val lastActive = device.lastActiveAt?.take(10)?.takeIf { it.isNotBlank() }
            val meta = buildList {
                if (isCurrentDevice) add(stringResource(Res.string.this_device_badge))
                device.deviceType.takeIf { it.isNotBlank() }?.let { add(it) }
                lastActive?.let { add(stringResource(Res.string.last_active_prefix, it)) }
            }.joinToString(" • ")

            if (meta.isNotEmpty()) {
                Text(
                    text = meta,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (isCurrentDevice) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }

        if (!isCurrentDevice) {
            Spacer(modifier = Modifier.width(8.dp))
            TextButton(onClick = onRevokeClick) {
                Text(
                    text = stringResource(Res.string.revoke_device),
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
                    color = MaterialTheme.colorScheme.error
                )
            }
        }
    }
}
