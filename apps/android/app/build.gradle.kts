import java.io.File
import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) {
        keystorePropsFile.inputStream().use { load(it) }
    }
}

fun signingProp(envName: String, propName: String): String? =
    System.getenv(envName)?.takeIf { it.isNotBlank() } ?: keystoreProps.getProperty(propName)?.takeIf { it.isNotBlank() }

val resolvedKeystorePath = signingProp("ANDROID_KEYSTORE_FILE", "storeFile")
val resolvedKeystoreFile = resolvedKeystorePath?.let { File(it) }?.takeIf { it.exists() }

android {
    namespace = "app.reamvault.suite"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.reamvault.suite"
        minSdk = 24
        targetSdk = 35
        versionCode = (System.getenv("ANDROID_VERSION_CODE")?.toIntOrNull() ?: 100)
        versionName = System.getenv("ANDROID_VERSION_NAME")?.takeIf { it.isNotBlank() } ?: "1.0.0"

        val defaultUrl = System.getenv("REAMVAULT_DEFAULT_URL")?.takeIf { it.isNotBlank() }
            ?: "https://146.103.45.20/app"
        buildConfigField("String", "DEFAULT_SERVER_URL", "\"$defaultUrl\"")
    }

    signingConfigs {
        if (resolvedKeystoreFile != null) {
            create("release") {
                storeFile = resolvedKeystoreFile
                storePassword = signingProp("ANDROID_KEYSTORE_PASSWORD", "storePassword")
                keyAlias = signingProp("ANDROID_KEY_ALIAS", "keyAlias")
                keyPassword = signingProp("ANDROID_KEY_PASSWORD", "keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfigs.findByName("release")?.let {
                signingConfig = it
            }
        }
        debug {
            applicationIdSuffix = ".debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("com.google.android.material:material:1.12.0")
}
