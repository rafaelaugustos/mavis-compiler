import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * Whether the Dart SDK runs here and the workspace's packages are resolved: without them a test
 * of the Dart frontend is skipped, as one of Swift is without Xcode, rather than failed.
 */
export const hasDart =
  existsSync(fileURLToPath(new URL('../../.dart_tool/package_config.json', import.meta.url))) &&
  spawnSync('dart', ['--version']).status === 0
