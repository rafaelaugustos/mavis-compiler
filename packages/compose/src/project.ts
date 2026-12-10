import { readFileSync } from 'node:fs'
import {
  mergeRequirements,
  usageEntries,
  type App,
  type NativeRequirements,
  type OutputFile,
  type Permission,
  type Platform,
} from '@rafaelaugusto/mavis-compiler-ir'
import { name, quote } from './kotlin.js'
import { folder } from './layout.js'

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
const androidBuild = (app: App, base: string, extra: string) => `plugins {
    id("com.android.application") version "8.13.2"
    id("org.jetbrains.kotlin.android") version "2.2.20"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.20"
}

android {
    namespace = ${quote(base)}
    compileSdk = 36
    defaultConfig {
        applicationId = ${quote(app.identifier)}
        minSdk = 23
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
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
    implementation("androidx.compose.foundation:foundation:1.9.1")${extra}
}
`

const desktopBuild = (base: string, extra: string, usage: string) => `plugins {
    kotlin("jvm") version "2.2.20"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.20"
    id("org.jetbrains.compose") version "1.9.1"
}

kotlin { jvmToolchain(17) }

dependencies {
    implementation(compose.desktop.currentOs)${extra}
}

compose.desktop {
    application ${
      usage
        ? `{
        mainClass = "${base}.MainKt"
        nativeDistributions {
            macOS {
                infoPlist { extraKeysRawXml = ${quote(usage)} }
            }
        }
    }`
        : `{ mainClass = "${base}.MainKt" }`
    }
}
`

/**
 * What Android itself handles by recreating the activity, and a composable by drawing again:
 * turning, resizing, folding and the keyboard leave the app's state where it was, as they do on
 * an iPhone. A change of language still starts the activity over, as it restarts an iPhone app.
 */
const CONFIGURATION_CHANGES = [
  'orientation',
  'screenSize',
  'screenLayout',
  'smallestScreenSize',
  'density',
  'fontScale',
  'keyboard',
  'keyboardHidden',
  'navigation',
  'touchscreen',
  'uiMode',
].join('|')

/** What Android calls each permission that a native may ask the person for. */
const ANDROID_PERMISSIONS: Readonly<Record<Permission, (string | [string, number])[]>> = {
  camera: ['android.permission.CAMERA'],
  microphone: ['android.permission.RECORD_AUDIO'],
  location: [
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
  ],
  photos: [
    'android.permission.READ_MEDIA_IMAGES',
    ['android.permission.READ_EXTERNAL_STORAGE', 32],
  ],
  contacts: ['android.permission.READ_CONTACTS'],
  calendar: ['android.permission.READ_CALENDAR', 'android.permission.WRITE_CALENDAR'],
  bluetooth: [
    'android.permission.BLUETOOTH_CONNECT',
    'android.permission.BLUETOOTH_SCAN',
    ['android.permission.BLUETOOTH', 30],
    ['android.permission.BLUETOOTH_ADMIN', 30],
  ],
  motion: ['android.permission.ACTIVITY_RECOGNITION'],
  biometrics: ['android.permission.USE_BIOMETRIC'],
  speech: ['android.permission.RECORD_AUDIO'],
}

function xml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function packaged(
  files: OutputFile[],
  app: App,
  base: string,
  platform: Platform,
  assets: OutputFile[] = [],
  needsInternet = false,
  needed: Omit<NativeRequirements, 'span'> = mergeRequirements([], [], 'android'),
): OutputFile[] {
  const android = platform === 'mobile'
  const extra: string[] = []
  const has = (path: string) => files.some((file) => file.path === path)
  const presentations = has('designsystem/Presentations.kt')
  const material3 = [
    'designsystem/Fields.kt',
    'designsystem/Tabs.kt',
    'designsystem/Forms.kt',
    'data/Http.kt',
  ].some(has)
  if (material3)
    extra.push(
      android
        ? '"androidx.compose.material3:material3:1.4.0"'
        : '"org.jetbrains.compose.material3:material3:1.9.0"',
    )
  if (presentations && (!android || !material3))
    extra.push(android ? '"androidx.compose.material3:material3:1.4.0"' : 'compose.material')
  if (has('data/Http.kt')) extra.push('"com.squareup.okhttp3:okhttp:4.12.0"')
  if (has('util/Lists.kt'))
    extra.push('"org.jetbrains.kotlinx:kotlinx-collections-immutable:0.4.0"')
  if (has('data/Json.kt')) extra.push('"org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.1"')
  for (const coordinate of needed.dependencies[android ? 'android' : 'desktop'])
    extra.push(JSON.stringify(coordinate))
  const dependencies = extra.map((dependency) => `\n    implementation(${dependency})`).join('')
  const oldest = new Map<string, number | undefined>()
  const permit = (entry: string | [string, number]) => {
    const [permission, max] = typeof entry === 'string' ? [entry, undefined] : entry
    if (!oldest.has(permission) || max === undefined) oldest.set(permission, max)
  }
  if (needsInternet) permit('android.permission.INTERNET')
  for (const { name } of needed.permissions) ANDROID_PERMISSIONS[name].forEach(permit)
  needed.androidPermissions.forEach(permit)
  const declared = [...oldest]
    .map(
      ([permission, max]) =>
        `\n    <uses-permission android:name="${permission}"${max === undefined ? '' : ` android:maxSdkVersion="${max}"`} />`,
    )
    .join('')
  const metadata = needed.androidMetadata
    .map(
      ({ name, value }) =>
        `\n        <meta-data android:name="${xml(name)}" android:value="${xml(value)}" />`,
    )
    .join('')
  const src = `src/main/kotlin/${folder(base)}/`
  const asks = android && has('platform/MavisPermissions.kt')
  const root = `import ${base}.ui.${name(app.root)}${asks ? `\nimport ${base}.platform.MvPermissions` : ''}`
  const hosts: OutputFile[] = android
    ? [
        {
          path: 'gradle.properties',
          contents: 'android.useAndroidX=true\norg.gradle.jvmargs=-Xmx4g -Dfile.encoding=UTF-8\n',
        },
        {
          path: 'src/main/AndroidManifest.xml',
          contents: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">${declared}
    <application android:label="${app.name}" android:theme="@android:style/Theme.Material.Light.NoActionBar">${metadata}
        <activity android:name=".MainActivity" android:configChanges="${CONFIGURATION_CHANGES}"${has('designsystem/Interaction.kt') ? ' android:windowSoftInputMode="adjustResize"' : ''} android:exported="true">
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
          path: 'src/main/baseline-prof.txt',
          contents: baselineProfile(base),
        },
        {
          path: src + 'MainActivity.kt',
          contents: `package ${base}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.ui.Modifier
${root}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)${asks ? '\n        MvPermissions.activity = this' : ''}
        setContent { Box(Modifier.safeDrawingPadding()) { ${name(app.root)}() } }
    }${
      asks
        ? `

    override fun onDestroy() {
        if (MvPermissions.activity === this) MvPermissions.activity = null
        super.onDestroy()
    }`
        : ''
    }
}
`,
        },
      ]
    : [
        {
          path: src + 'Main.kt',
          contents: `package ${base}

import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
${root}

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
    repositories { google(); mavenCentral()${needed.repositories.map((url) => `; maven(${quote(url)})`).join('')} }
}
rootProject.name = ${quote(app.name)}
`,
    },
    {
      path: 'build.gradle.kts',
      contents: android
        ? androidBuild(app, base, dependencies)
        : desktopBuild(base, dependencies, usageEntries(needed.permissions)),
    },
    ...gradleWrapper(),
    ...hosts,
    ...assets.map((f) => ({
      ...f,
      path: `src/main/${android ? 'assets' : 'resources'}/mavis/${f.path}`,
    })),
    ...files.map((f) => ({ ...f, path: src + f.path })),
  ].map((f) => ({ ...f, path: app.name + '/' + f.path }))
}

/**
 * The app's own classes, compiled ahead of time when it is installed so that its first launch
 * and first scroll do not wait for the JIT. Compose and the libraries bring profiles of their own.
 */
function baselineProfile(base: string): string {
  const classes = folder(base)
  return `HSPL${classes}/**->**(**)**\nL${classes}/**;\n`
}
