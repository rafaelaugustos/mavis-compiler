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
const androidBuild = (app: App, extra: string) => `plugins {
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
    implementation("androidx.compose.foundation:foundation:1.9.1")${extra}
}
`

const desktopBuild = (extra: string) => `plugins {
    kotlin("jvm") version "2.2.20"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.20"
    id("org.jetbrains.compose") version "1.9.1"
}

kotlin { jvmToolchain(17) }

dependencies {
    implementation(compose.desktop.currentOs)${extra}
}

compose.desktop {
    application { mainClass = "typewing.generated.TypewingMainKt" }
}
`

export function packaged(
  files: OutputFile[],
  app: App,
  platform: Platform,
  assets: OutputFile[] = [],
  needsInternet = false,
): OutputFile[] {
  const android = platform === 'mobile'
  const extra: string[] = []
  const presentations = files.some((file) => file.path === 'TypewingPresentations.kt')
  const material3 = files.some((f) =>
    ['TypewingFields.kt', 'TypewingTabs.kt', 'TypewingForms.kt', 'TypewingHTTP.kt'].includes(
      f.path,
    ),
  )
  if (material3)
    extra.push(
      android
        ? '"androidx.compose.material3:material3:1.4.0"'
        : '"org.jetbrains.compose.material3:material3:1.9.0"',
    )
  if (presentations && (!android || !material3))
    extra.push(android ? '"androidx.compose.material3:material3:1.4.0"' : 'compose.material')
  if (files.some((file) => file.path === 'TypewingHTTP.kt'))
    extra.push('"com.squareup.okhttp3:okhttp:4.12.0"')
  if (files.some((file) => file.path === 'TypewingJSON.kt'))
    extra.push('"org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.1"')
  const dependencies = extra.map((dependency) => `\n    implementation(${dependency})`).join('')
  const src = 'src/main/kotlin/typewing/generated/'
  const hosts: OutputFile[] = android
    ? [
        {
          path: 'gradle.properties',
          contents:
            'android.useAndroidX=true\n' +
            (presentations || material3
              ? 'org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8\n'
              : ''),
        },
        {
          path: 'src/main/AndroidManifest.xml',
          contents: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">${needsInternet ? '\n    <uses-permission android:name="android.permission.INTERNET" />' : ''}
    <application android:label="${app.name}" android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity android:name="typewing.generated.TypewingActivity"${files.some((f) => f.path === 'TypewingInteraction.kt') ? ' android:windowSoftInputMode="adjustResize"' : ''} android:exported="true">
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
    {
      path: 'build.gradle.kts',
      contents: android ? androidBuild(app, dependencies) : desktopBuild(dependencies),
    },
    ...gradleWrapper(),
    ...hosts,
    ...assets.map((f) => ({
      ...f,
      path: `src/main/${android ? 'assets' : 'resources'}/typewing/${f.path}`,
    })),
    ...files.map((f) => ({ ...f, path: src + f.path })),
  ].map((f) => ({ ...f, path: app.name + '/' + f.path }))
}
