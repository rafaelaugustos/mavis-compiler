// Generate the normal Typewing host, then install Relay's original Android launch artwork.
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const example = fileURLToPath(new URL('.', import.meta.url))
const root = resolve(example, '../..')
if (!process.argv[2]) throw new Error('Pass an output directory for the generated Android project')
const out = resolve(process.argv[2])
execFileSync(
  process.execPath,
  [
    join(root, 'packages/compiler/dist/cli.js'),
    'build',
    'examples/relay/Relay.vue',
    '--target',
    'compose',
    '--app',
    'Relay',
    '--id',
    'dev.typewing.relay',
    '--out',
    out,
  ],
  { cwd: root, stdio: 'inherit' },
)
const main = join(out, 'Relay/src/main')
cpSync(join(example, 'android/res'), join(main, 'res'), { recursive: true })
const path = join(main, 'AndroidManifest.xml')
const manifest = readFileSync(path, 'utf8')
  .replace('@android:style/Theme.Material.Light.NoActionBar', '@style/RelayHostTheme')
  .replace(
    '<activity android:name=',
    '<activity android:theme="@style/RelayLaunchTheme" android:name=',
  )
if (
  !manifest.includes('android:theme="@style/RelayLaunchTheme"') ||
  !manifest.includes('android:theme="@style/RelayHostTheme"')
) {
  throw new Error(
    'Relay launch and application themes must both be present in the generated manifest',
  )
}
writeFileSync(path, manifest)

// This host supplies the optional native frame gauge and the same system insets as Relay.
cpSync(
  join(example, 'android/TypewingActivity.kt'),
  join(main, 'kotlin/typewing/generated/TypewingActivity.kt'),
)
