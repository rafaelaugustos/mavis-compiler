import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { compile } from '@rafaelaugusto/mavis-compiler'
import { hasDart } from '../../../test/support/dart.js'

const root = mkdtempSync(join(tmpdir(), 'mavis-dart-i18n-'))
const config = new URL('../../../.dart_tool/package_config.json', import.meta.url)

describe.skipIf(!hasDart)('t in Dart', () => {
  beforeAll(() => {
    const resolved = JSON.parse(readFileSync(config, 'utf8'))
    for (const pkg of resolved.packages) pkg.rootUri = new URL(pkg.rootUri, config).href
    resolved.packages.push({
      name: 'probe',
      rootUri: pathToFileURL(root + '/').href,
      packageUri: 'lib/',
      languageVersion: '3.10',
    })
    mkdirSync(join(root, '.dart_tool'))
    mkdirSync(join(root, 'locales'))
    writeFileSync(join(root, '.dart_tool/package_config.json'), JSON.stringify(resolved))
    writeFileSync(join(root, 'pubspec.yaml'), 'name: probe\nenvironment:\n  sdk: ^3.10.0\n')
    writeFileSync(
      join(root, 'locales/en.json'),
      JSON.stringify({ cart: { items: { one: '{count} item', other: '{count} items' } } }),
    )
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('reads the translations of the app as Vue and React do', { timeout: 120_000 }, () => {
    writeFileSync(
      join(root, 'cart.dart'),
      `import 'package:mavis_compiler/mavis_compiler.dart';

class Cart extends Component {
  List<String> items = ['Tea'];

  @override
  View build() => Text(t('cart.items', {'count': items.length}));
}
`,
    )
    const view = (target: 'swiftui' | 'compose', end: string) => {
      const result = compile({
        root,
        files: ['cart.dart'],
        target,
        translations: { folder: 'locales', fallback: 'en' },
      })
      expect(result.diagnostics).toEqual([])
      return result.files.find(({ path }) => path.endsWith(end))?.contents ?? ''
    }
    expect(view('swiftui', 'Views/Cart.swift')).toContain(
      'MvI18n.t("cart.items", ["count": "\\(items.count)"], count: items.count)',
    )
    expect(view('compose', 'ui/Cart.kt')).toContain(
      'MvI18n.t("cart.items", mapOf("count" to (__mvState.items.size.toLong().toString())), count = __mvState.items.size.toLong())',
    )
  })
})
