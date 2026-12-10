plugins {
    id("com.android.application") version "8.13.2"
    id("org.jetbrains.kotlin.android") version "2.2.20"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.20"
}

/** The upload key of Google Play, from MAVIS_UPLOAD_* or from mavis.upload.* in gradle.properties. */
fun upload(name: String): String? =
    providers.environmentVariable("MAVIS_UPLOAD_" + name.uppercase())
        .orElse(providers.gradleProperty("mavis.upload." + name.lowercase()))
        .orNull

android {
    namespace = "com.example.expenses"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.example.expenses"
        minSdk = 23
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }
    signingConfigs {
        upload("keystore")?.let { keystore ->
            create("upload") {
                storeFile = file(keystore)
                storePassword = upload("store_password")
                keyAlias = upload("key_alias")
                keyPassword = upload("key_password") ?: upload("store_password")
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("upload")
        }
    }
    buildFeatures { compose = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin { jvmToolchain(17) }

dependencies {
    implementation("androidx.activity:activity-compose:1.11.0")
    implementation("androidx.compose.foundation:foundation:1.9.1")
    implementation("androidx.compose.ui:ui-tooling-preview:1.9.1")
    implementation("org.jetbrains.kotlinx:kotlinx-collections-immutable:0.4.0")
    debugImplementation("androidx.compose.ui:ui-tooling:1.9.1")
}
