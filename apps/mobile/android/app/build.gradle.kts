import com.google.gms.googleservices.GoogleServicesPlugin.MissingGoogleServicesStrategy
import com.google.gms.googleservices.GoogleServicesTask
import java.util.Properties

// Google Maps key from android/local.properties (git-ignored) or -PGOOGLE_MAPS_API_KEY; empty → the app uses the
// mock map. Prod builds stop without it (below).
val googleMapsApiKey: String = Properties().run {
    rootProject.file("local.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
    getProperty("GOOGLE_MAPS_API_KEY") ?: providers.gradleProperty("GOOGLE_MAPS_API_KEY").getOrElse("")
}

// Upload keystore from android/key.properties (git-ignored, see README). Absent → release builds use debug signing.
val keyProperties: Properties? = rootProject.file("key.properties").takeIf { it.exists() }
    ?.let { file -> Properties().apply { file.inputStream().use { load(it) } } }

plugins {
    id("com.android.application")
    id("com.google.gms.google-services")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

googleServices {
    missingGoogleServicesStrategy = MissingGoogleServicesStrategy.IGNORE
}

// The plugin's missing-file path returns before clearing output from a prior build.
tasks.withType<GoogleServicesTask>().configureEach {
    doLast {
        if (googleServicesJsonFiles.get().none { it.isFile }) {
            outputDirectory.get().asFile.deleteRecursively()
            gmpAppId.get().asFile.delete()
        }
    }
}

android {
    namespace = "sa.jazlah.app"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        isCoreLibraryDesugaringEnabled = true
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "sa.jazlah.app"
        minSdk = 26
        resValue("string", "transactional_channel_id", "transactional")
        manifestPlaceholders["googleMapsApiKey"] = googleMapsApiKey
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    buildFeatures {
        resValues = true
    }

    // flutter run --flavor <dev|staging|prod> -t lib/main_<flavor>.dart
    flavorDimensions += "env"
    productFlavors {
        create("dev") {
            dimension = "env"
            applicationIdSuffix = ".dev"
            resValue("string", "app_name", "JAZLA Dev")
        }
        create("staging") {
            dimension = "env"
            applicationIdSuffix = ".staging"
            resValue("string", "app_name", "جزلة تجريبي")
        }
        create("prod") {
            dimension = "env"
            resValue("string", "app_name", "جزلة")
        }
    }

    signingConfigs {
        if (keyProperties != null) {
            create("release") {
                storeFile = rootProject.file(keyProperties.getProperty("storeFile"))
                storePassword = keyProperties.getProperty("storePassword")
                keyAlias = keyProperties.getProperty("keyAlias")
                keyPassword = keyProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // Debug signing only when key.properties is absent (CI, dev); store uploads need the release key.
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }
}

// A prod build without a Maps key would ship the mock map: stop with a clear message instead.
tasks.configureEach {
    if (name.startsWith("preProd") && name.endsWith("Build")) {
        doFirst {
            if (googleMapsApiKey.isBlank()) {
                throw GradleException(
                    "GOOGLE_MAPS_API_KEY is empty: set it in android/local.properties (or -PGOOGLE_MAPS_API_KEY) for prod builds.",
                )
            }
        }
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
