import { readFileSync } from 'node:fs'
import type { App, OutputFile, Platform } from '@rafaelaugusto/typewing-ir'
import { name, quote } from './kotlin.js'

const wrapper = [
  'gradlew',
  'gradlew.bat',
  'gradle/wrapper/gradle-wrapper.properties',
  'gradle/wrapper/gradle-wrapper.jar',
]

function gradleWrapper(): OutputFile[] {
  return wrapper.map((path) => {
    const data = readFileSync(new URL(`../templates/wrapper/${path}`, import.meta.url))
    return path.endsWith('.jar')
      ? { path, contents: data.toString('base64'), encoding: 'base64' }
      : {
          path,
          contents: data.toString('utf8'),
          ...(path === 'gradlew' ? { executable: true } : {}),
        }
  })
}
const androidBuild = (app: App) => `plugins {
    id("com.android.application") version "8.13.2"
    id("org.jetbrains.kotlin.android") version "2.2.20"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.20"
}

android {
    namespace = "typewing.generated"
    compileSdk = 36
    defaultConfig {
        applicationId = ${quote(app.identifier)}
        minSdk = 23
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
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
}
`

const desktopBuild = `plugins {
    kotlin("jvm") version "2.2.20"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.20"
    id("org.jetbrains.compose") version "1.9.1"
}

kotlin { jvmToolchain(17) }

dependencies {
    implementation(compose.desktop.currentOs)
}

compose.desktop {
    application { mainClass = "typewing.generated.TypewingMainKt" }
}
`

export function packaged(files: OutputFile[], app: App, platform: Platform): OutputFile[] {
  const android = platform === 'mobile'
  const src = 'src/main/kotlin/typewing/generated/'
  const hosts: OutputFile[] = android
    ? [
        { path: 'gradle.properties', contents: 'android.useAndroidX=true\n' },
        {
          path: 'src/main/AndroidManifest.xml',
          contents: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="${app.name}" android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity android:name="typewing.generated.TypewingActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`,
        },
        {
          path: src + 'TypewingActivity.kt',
          contents: `package typewing.generated

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.ui.Modifier

class TypewingActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Box(Modifier.safeDrawingPadding()) { ${name(app.root)}() } }
    }
}
`,
        },
      ]
    : [
        {
          path: src + 'TypewingMain.kt',
          contents: `package typewing.generated

import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application

fun main() = application {
    Window(onCloseRequest = ::exitApplication, title = ${quote(app.name)}) { ${name(app.root)}() }
}
`,
        },
      ]
  return [
    {
      path: 'settings.gradle.kts',
      contents: `pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositories { google(); mavenCentral() }
}
rootProject.name = ${quote(app.name)}
`,
    },
    { path: 'build.gradle.kts', contents: android ? androidBuild(app) : desktopBuild },
    ...gradleWrapper(),
    ...hosts,
    ...files.map((f) => ({ ...f, path: src + f.path })),
  ].map((f) => ({ ...f, path: app.name + '/' + f.path }))
}
