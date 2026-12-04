package sa.jazlah.app

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private companion object {
        const val ORDER_EXTRA = "sa.jazlah.app.push.ORDER"
    }

    private var push: MethodChannel? = null
    private var dartReady = false
    private var pendingOrder: String? = null
    private var nextNotificationId = kotlin.random.Random.nextInt()

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val notifications = getSystemService(NotificationManager::class.java)
        push = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "jazlah/push")
        push?.setMethodCallHandler { call, result ->
            when (call.method) {
                "configuredAppVersion" -> {
                    val configured = resources.getIdentifier("google_app_id", "string", packageName) != 0
                    result.success(if (configured) packageManager.getPackageInfo(packageName, 0).versionName else null)
                }
                "createChannel" -> {
                    notifications.createNotificationChannel(
                        NotificationChannel(
                            requireNotNull(call.argument<String>("id")),
                            requireNotNull(call.argument<String>("name")),
                            NotificationManager.IMPORTANCE_HIGH,
                        ),
                    )
                    result.success(null)
                }
                "takeInitialOrder" -> {
                    dartReady = true
                    val initialOrder = takeOrder(intent)
                    result.success(pendingOrder ?: initialOrder)
                    pendingOrder = null
                }
                "show" -> {
                    val allowed = Build.VERSION.SDK_INT < 33 ||
                        checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
                    if (allowed && notifications.areNotificationsEnabled()) {
                        val id = nextNotificationId++
                        val launch = Intent(this, MainActivity::class.java).apply {
                            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                            putExtra(ORDER_EXTRA, call.argument<String>("order"))
                        }
                        val tap = PendingIntent.getActivity(
                            this, id, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
                        )
                        val notification = Notification.Builder(this, requireNotNull(call.argument<String>("channel")))
                            .setSmallIcon(android.R.drawable.ic_dialog_info)
                            .setContentTitle(call.argument<String>("title"))
                            .setContentText(call.argument<String>("body"))
                            .setContentIntent(tap)
                            .setAutoCancel(true)
                            .build()
                        notifications.notify(id, notification)
                    }
                    result.success(null)
                }
                else -> result.notImplemented()
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        takeOrder(intent)?.let { order ->
            if (dartReady) push?.invokeMethod("opened", order) else pendingOrder = order
        }
    }

    private fun takeOrder(intent: Intent): String? =
        intent.getStringExtra(ORDER_EXTRA).also { intent.removeExtra(ORDER_EXTRA) }

    override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
        push?.setMethodCallHandler(null)
        push = null
        dartReady = false
        super.cleanUpFlutterEngine(flutterEngine)
    }
}
