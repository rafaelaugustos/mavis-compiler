import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { hasSwift, typecheck } from '../../../test/support/swift.js'
import { compile, type Target } from '../src/compile.js'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const made: string[] = []

function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(root, '.mavis-natives-'))
  made.push(dir)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  return dir
}

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const declaration = `import { nativeFunction, nativeView } from '@rafaelaugusto/mavis-compiler/native'

export const MapView = nativeView<{
  latitude: number
  longitude: number
  zoom?: number
  onPinTap?: (id: string) => void
}>()

export const vibrate = nativeFunction<(strength: number) => void>()
export const greeting = nativeFunction<(name: string) => string>()
`

const swift = `import SwiftUI

struct MapView: View {
    let latitude: Double
    let longitude: Double
    var zoom: Double = 12
    var onPinTap: ((String) -> Void)? = nil

    var body: some View {
        Text("\\(latitude), \\(longitude) at \\(zoom)").onTapGesture { onPinTap?("center") }
    }
}

func vibrate(strength: Double) {}

func greeting(name: String) -> String { name.isEmpty ? "Tap the map" : name }
`

const kotlin = `package anywhere

import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

@Composable
fun MapView(
    latitude: Double,
    longitude: Double,
    zoom: Double? = null,
    onPinTap: ((String) -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    BasicText("$latitude, $longitude", modifier)
}

fun vibrate(strength: Double) {}

fun greeting(name: String): String = name
`

const sources = {
  'App.vue': `<script setup lang="ts">
import { ref } from 'vue'
import { MapView, greeting, vibrate } from './native/maps'
const place = ref('')
const zoom = ref(3)
function tapped(id: string) {
  place.value = id
  vibrate(1)
}
</script>
<template>
  <Column>
    <Text>{{ greeting(place) }}</Text>
    <MapView :latitude="-23.5" :longitude="-46.6" :zoom="zoom" @pin-tap="tapped" />
    <Button @click="vibrate(0.5)">Buzz</Button>
  </Column>
</template>`,
  'App.tsx': `import { useState } from 'react'
import { Button, Column, Text } from '@rafaelaugusto/mavis-compiler-react/ui'
import { MapView, greeting, vibrate } from './native/maps'

export default function App() {
  const [place, setPlace] = useState('')
  const [zoom] = useState(3)
  function tapped(id: string) {
    setPlace(id)
    vibrate(1)
  }
  return (
    <Column>
      <Text>{greeting(place)}</Text>
      <MapView latitude={-23.5} longitude={-46.6} zoom={zoom} onPinTap={tapped} />
      <Button onClick={() => vibrate(0.5)}>Buzz</Button>
    </Column>
  )
}`,
}

function build(dir: string, entry: string, target: Target, platform?: 'desktop') {
  return compile({
    root: dir,
    files: [join(dir, entry)],
    target,
    ...(platform && { platform }),
    app: { name: 'Maps', identifier: 'com.example.maps' },
  })
}

const file = (result: ReturnType<typeof build>, end: string) =>
  result.files.find(({ path }) => path.endsWith(end))?.contents ?? ''

describe.each(Object.entries(sources))('natives shown and called from %s', (entry, source) => {
  const files = {
    [entry]: source,
    'native/maps.ts': declaration,
    'native/maps.swift': swift,
    'native/maps.kt': kotlin,
  }

  it('calls each native directly in Swift, beside the Swift written for it', () => {
    const dir = project(files)
    const result = build(dir, entry, 'swiftui')
    expect(result.diagnostics).toEqual([])
    expect(file(result, 'Sources/Native/maps.swift')).toBe(swift)
    const view = file(result, 'Sources/Views/App.swift')
    expect(view).toContain('Text(verbatim: greeting(name: place))')
    expect(view).toContain(`            MapView(
                latitude: -23.5,
                longitude: -46.6,
                zoom: Double(zoom),
                onPinTap: { id in
                    tapped(id)
                }
            )`)
    expect(view).toContain('vibrate(strength: 0.5)')
    expect(view).toContain('vibrate(strength: 1.0)')
  })

  it.skipIf(!hasSwift)('type-checks with the Swift written for it', { timeout: 120_000 }, () => {
    const dir = project(files)
    const result = build(dir, entry, 'swiftui')
    const out = join(dir, 'out')
    const paths = result.files
      .filter(({ path }) => path.endsWith('.swift') && path.includes('/Sources/'))
      .map(({ path, contents }) => {
        const written = join(out, path)
        mkdirSync(dirname(written), { recursive: true })
        writeFileSync(written, contents)
        return written
      })
    const checked = typecheck(paths)
    expect(checked.stderr).toBe('')
    expect(checked.status).toBe(0)
  })

  it('calls each native directly in Kotlin, in the platform package of the app', () => {
    const dir = project(files)
    const result = build(dir, entry, 'compose')
    expect(result.diagnostics).toEqual([])
    const written = file(result, '/com/example/maps/platform/maps.kt')
    expect(written.split('\n').slice(0, 3)).toEqual([
      'package com.example.maps.platform',
      '',
      'import androidx.compose.foundation.text.BasicText',
    ])
    const view = file(result, '/com/example/maps/ui/App.kt')
    expect(view).toContain('import com.example.maps.platform.*')
    expect(view).toContain(`        MapView(
            latitude = -23.5,
            longitude = -46.6,
            zoom = __mvState.zoom.toDouble(),
            onPinTap = mvHandler@{ id ->
                __mvState.tapped(id)
            },
            modifier = Modifier,
        )`)
    expect(view).toContain('vibrate(1.0)')
    expect(view).toContain('greeting(__mvState.place)')
  })
})

describe('the files that implement natives', () => {
  const app = (extra: Record<string, string>) =>
    project({ 'App.vue': sources['App.vue'], 'native/maps.ts': declaration, ...extra })

  it('says which file is missing for a target', () => {
    const dir = app({ 'native/maps.kt': kotlin })
    const messages = build(dir, 'App.vue', 'swiftui').diagnostics.map(
      ({ code, message }) => `${code}: ${message}`,
    )
    expect(messages).toEqual([
      'missing-native: native/maps.swift was not found: it writes MapView, greeting, vibrate in Swift',
    ])
  })

  it('says how to write a native that its file does not declare', () => {
    const dir = app({ 'native/maps.swift': 'import SwiftUI\n', 'native/maps.kt': '' })
    const swiftMessages = build(dir, 'App.vue', 'swiftui').diagnostics.map(({ message }) => message)
    expect(swiftMessages).toEqual([
      'native/maps.swift has no MapView: write struct MapView: View { let latitude: Double; let longitude: Double; var zoom: Double = …; var onPinTap: ((String) -> Void)? = nil }',
      'native/maps.swift has no vibrate: write func vibrate(strength: Double)',
      'native/maps.swift has no greeting: write func greeting(name: String) -> String',
    ])
    const kotlinMessages = build(dir, 'App.vue', 'compose').diagnostics.map(
      ({ message }) => message,
    )
    expect(kotlinMessages[0]).toBe(
      'native/maps.kt has no MapView: write @Composable fun MapView(latitude: Double, longitude: Double, zoom: Double? = null, onPinTap: ((String) -> Unit)? = null, modifier: Modifier = Modifier)',
    )
  })

  it('takes the Kotlin written for one platform over the one written for both', () => {
    const desktop = kotlin.replace('BasicText("$latitude', 'BasicText("desktop $latitude')
    const dir = app({ 'native/maps.kt': kotlin, 'native/maps.desktop.kt': desktop })
    const android = file(build(dir, 'App.vue', 'compose'), '/platform/maps.kt')
    const onDesktop = file(build(dir, 'App.vue', 'compose', 'desktop'), '/platform/maps.kt')
    expect(android).not.toContain('desktop $latitude')
    expect(onDesktop).toContain('desktop $latitude')
  })

  it('refuses what it cannot carry across to the native code', () => {
    const dir = project({
      'App.vue': `<script setup lang="ts">
import { scan, badView } from './native/later'
function go() { scan() }
</script>
<template><Button @click="go()">Scan</Button></template>`,
      'native/later.ts': `import { nativeFunction, nativeView } from '@rafaelaugusto/mavis-compiler/native'
export const scan = nativeFunction<() => Promise<string>>()
export const badView = nativeView<{ title: string }>()
`,
    })
    const messages = build(dir, 'App.vue', 'swiftui').diagnostics.map(
      ({ code, message }) => `${code}: ${message}`,
    )
    expect(messages).toEqual([
      'refused-native: scan cannot be called: its declaration is refused',
      'unsupported-native: A native function gives its result at once for now: a native view hands one over later through a callback',
      'unsupported-name: badView cannot name a native view: it has to start with a capital letter',
    ])
  })

  it('lets an optional prop be left out, and asks for a required one', () => {
    const dir = app({ 'native/maps.swift': swift })
    const entry = join(dir, 'Partial.vue')
    writeFileSync(
      entry,
      `<script setup lang="ts">
import { MapView } from './native/maps'
</script>
<template><Column><MapView :longitude="1" /><MapView :latitude="1" :longitude="2" /></Column></template>`,
    )
    const messages = compile({ root: dir, files: [entry] }).diagnostics.map(
      ({ code, message }) => `${code}: ${message}`,
    )
    expect(messages).toEqual(['missing-prop: MapView needs latitude'])
  })
})
