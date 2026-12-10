import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { fixtures } from '../../../test/support/fixtures.js'
import { compile, describeApp, formatDiagnostic } from '../src/index.js'

const refusals = fileURLToPath(new URL('./refusals/', import.meta.url))

describe.each(fixtures)('$name', (fixture) => {
  it('compiles from source to Swift', () => {
    const { files, diagnostics } = compile({
      root: fixture.root,
      files: fixture.sources('vue', '.vue'),
    })
    expect(diagnostics).toEqual([])
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      expect(file.contents).toBe(readFileSync(join(fixture.expected('swiftui'), file.path), 'utf8'))
    }
  })
})

describe('imports', () => {
  it('compiles the components that the files it is given import', () => {
    const fixture = fixtures.find(({ name }) => name === 'checklist')!
    const sources = fixture.sources('vue', '.vue')
    const entry = sources.filter((path) => path.endsWith('Checklist.vue'))
    const whole = compile({ root: fixture.root, files: sources })
    const followed = compile({ root: fixture.root, files: entry })
    expect(followed.diagnostics).toEqual([])
    expect(followed.files.map(({ path }) => path)).toEqual([
      'Views/Checklist.swift',
      'Views/ChecklistItem.swift',
      'Views/ChecklistSummary.swift',
      'Support/MvComputed.swift',
    ])
    expect(followed.files).toEqual(whole.files)
  })
})

describe('an app', () => {
  const fixture = fixtures.find(({ name }) => name === 'checklist')!
  const sources = fixture.sources('vue', '.vue')
  const first = (name: string) => [
    ...sources.filter((path) => path.endsWith(name)),
    ...sources.filter((path) => !path.endsWith(name)),
  ]

  it('opens on the component of the first file', () => {
    const { files, diagnostics } = compile({
      root: fixture.root,
      files: first('Checklist.vue'),
      app: describeApp('Packing'),
    })
    expect(diagnostics).toEqual([])
    const entry = files.find(({ path }) => path === 'Packing.swiftpm/Sources/App/PackingApp.swift')!
    expect(entry.contents).toContain('            Checklist()\n')
  })

  it('is a package to run on a Mac when it is for the desktop', () => {
    const { files, diagnostics } = compile({
      root: fixture.root,
      files: first('Checklist.vue'),
      app: describeApp('Packing'),
      platform: 'desktop',
    })
    expect(diagnostics).toEqual([])
    expect(files.map(({ path }) => path).slice(0, 2)).toEqual([
      'Packing/Package.swift',
      'Packing/Sources/App/PackingApp.swift',
    ])
  })

  it('reports a first file whose component cannot open it', () => {
    const { files, diagnostics } = compile({
      root: fixture.root,
      files: first('ChecklistItem.vue'),
      app: describeApp('Packing'),
    })
    expect(files).toEqual([])
    expect(diagnostics.map(formatDiagnostic)).toEqual([
      'vue/ChecklistItem.vue:1:1: error: An app opens on a component that is given nothing, and ChecklistItem has props [unsupported-app]',
    ])
  })

  it('is told apart by an identifier to try it with, unless it is given its own', () => {
    expect(describeApp('Packing')).toEqual({ name: 'Packing', identifier: 'com.example.packing' })
    expect(describeApp('Packing', 'app.lists.packing').identifier).toBe('app.lists.packing')
  })

  it('is called by what can be a name in Swift, and told apart by words with dots', () => {
    for (const name of ['', '2go', 'My App', 'my-app', 'Café']) {
      expect(() => describeApp(name)).toThrow('letters and digits')
    }
    for (const identifier of ['packing', 'com..packing', 'com.example.my app', 'com.example."']) {
      expect(() => describeApp('Packing', identifier)).toThrow('words with dots')
    }
  })
})

describe('refusals', () => {
  const refused = (name: string) => {
    const { files, diagnostics } = compile({ root: refusals, files: [join(refusals, name)] })
    expect(files).toEqual([])
    return diagnostics.map(formatDiagnostic)
  }

  it('writes nothing when the backend refuses', () => {
    expect(refused('Fractions.vue')).toEqual([
      'Fractions.vue:8:3: error: A number that may have a fraction cannot say how many times to repeat [unsupported-count]',
    ])
  })

  it('reports what the target cannot express, where the source says it', () => {
    expect(refused('Lists.vue')).toEqual([
      'Lists.vue:9:5: error: An array cannot be turned into text yet [unsupported-array-text]',
      'Lists.vue:10:5: error: Only the item, one of its fields or its position can be a key for now [unsupported-key]',
    ])
  })

  it('refuses the effects and watchers that SwiftUI would not run as Vue does', () => {
    expect(refused('Effects.vue')).toEqual([
      'Effects.vue:18:1: error: An effect that changes what it reads is not supported yet, and this one changes count [unsupported-effect]',
      'Effects.vue:21:1: error: An effect that changes what it reads is not supported yet, and this one changes count [unsupported-effect]',
      'Effects.vue:25:1: error: An effect that changes what it reads is not supported yet, and this one changes log [unsupported-effect]',
      'Effects.vue:28:1: error: An effect that reads nothing is not supported yet [unsupported-effect]',
      'Effects.vue:31:1: error: What this effect reads cannot be told ahead: it calls rename, which is handed an object [unsupported-effect]',
      'Effects.vue:34:1: error: The previous values of several sources are not supported yet [unsupported-watch]',
    ])
  })

  it('refuses what a component cannot be in SwiftUI, where the component says it', () => {
    expect(refused('Halving.vue')).toEqual([
      'parts/Raising.vue:5:28: error: The change event is onChange in the view, which is already the name of something else [reserved-name]',
      'parts/Raising.vue:16:1: error: An effect that raises an event is not supported yet, and this one raises change: watch what it depends on [unsupported-effect]',
      'parts/Raising.vue:19:1: error: An effect that raises an event is not supported yet, and this one raises change: watch what it depends on [unsupported-effect]',
    ])
  })

  it('refuses what an array method would do differently in Swift', () => {
    expect(refused('Arrays.vue')).toEqual([
      'Arrays.vue:17:3: error: A number that may have a fraction cannot say where elements are taken out, or how many [unsupported-position]',
      'Arrays.vue:18:3: error: includes on numbers that may have a fraction is not supported yet: it finds NaN, which no comparison does [unsupported-search]',
      'Arrays.vue:25:1: error: What this effect reads cannot be told ahead: it reads an object that it only gets as it runs [unsupported-effect]',
      'Arrays.vue:28:1: error: An effect that changes what it reads is not supported yet, and this one changes picked.done [unsupported-effect]',
    ])
  })

  it('refuses the objects, keys and counts that Swift cannot take', () => {
    expect(refused('Objects.vue')).toEqual([
      'Objects.vue:4:1: error: Text is a type that the generated view itself uses [reserved-name]',
      'Objects.vue:20:5: error: An object cannot be turned into text yet [unsupported-object-text]',
      'Objects.vue:21:5: error: An object cannot be a key: use one of its fields [unsupported-key]',
      'Objects.vue:22:5: error: Only the item, one of its fields or its position can be a key for now [unsupported-key]',
      'Objects.vue:23:5: error: Only the item, one of its fields or its position can be a key for now [unsupported-key]',
      'Objects.vue:24:5: error: A number that may have a fraction cannot say how many times to repeat [unsupported-count]',
    ])
  })
})
