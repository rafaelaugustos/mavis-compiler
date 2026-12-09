import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

/** The views are for iOS, and a bar has places there that a Mac has not. */
const IOS = ['--sdk', 'iphonesimulator']
const TARGET = 'arm64-apple-ios17.0-simulator'

export const hasSwift = spawnSync('xcrun', [...IOS, '--find', 'swiftc']).status === 0

export interface Checked {
  status: number | null
  stderr: string
}

/** Type-checks Swift files together, as the sources of one app for iOS. */
export function typecheck(paths: string[]): Checked {
  return spawnSync(
    'xcrun',
    [...IOS, 'swiftc', '-typecheck', '-parse-as-library', '-target', TARGET, ...paths],
    { encoding: 'utf8' },
  )
}

const developer = spawnSync('xcode-select', ['-p'], { encoding: 'utf8' }).stdout?.trim() ?? ''

/** What Xcode reads a package manifest against, which is where an app product is declared. */
const MANIFEST_API = join(
  developer,
  '../SharedFrameworks/SwiftPM.framework/Versions/A/SharedSupport/ManifestAPI',
)

export const hasManifestAPI = existsSync(join(MANIFEST_API, 'AppleProductTypes.swiftmodule'))

export function typecheckManifest(path: string): Checked {
  return spawnSync(
    'xcrun',
    ['swiftc', '-typecheck', '-I', MANIFEST_API, '-package-description-version', '5.9', path],
    { encoding: 'utf8' },
  )
}
