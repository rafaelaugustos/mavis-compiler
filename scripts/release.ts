import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface Manifest {
  name: string
  version: string
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

const root = fileURLToPath(new URL('../', import.meta.url))
const folders = () =>
  readdirSync(join(root, 'packages')).map((folder) => join(root, 'packages', folder))
const read = (folder: string): Manifest =>
  JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))

export const manifests = (): Manifest[] => folders().map(read)

/** What a package names, to run or to be tested, with the range it names each at. */
const pins = (manifest: Manifest) => ({ ...manifest.devDependencies, ...manifest.dependencies })

/** The packages of this repository that one of them names. */
function internal(manifest: Manifest, all: Manifest[]): string[] {
  return Object.keys(pins(manifest)).filter((name) => all.some((each) => each.name === name))
}

/** Each package after the ones it depends on, so that a release that stops halfway leaves none that cannot be installed. */
export function inOrder(all: Manifest[]): Manifest[] {
  const placed: Manifest[] = []
  const place = (manifest: Manifest, through: string[]) => {
    if (placed.includes(manifest)) return
    if (through.includes(manifest.name)) {
      throw new Error(`${[...through, manifest.name].join(' → ')}: they depend on each other`)
    }
    for (const name of internal(manifest, all)) {
      place(
        all.find((each) => each.name === name)!,
        [...through, manifest.name],
      )
    }
    placed.push(manifest)
  }
  for (const manifest of [...all].sort((a, b) => a.name.localeCompare(b.name))) place(manifest, [])
  return placed
}

/** Why a tag cannot be released: every package goes out at its version, and names the others at exactly that version. */
export function refuseTag(tag: string, all: Manifest[]): string[] {
  const version = tag.slice(1)
  if (!/^v\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(tag))
    return [`${tag} is not a version tag, as v0.1.0`]
  return all.flatMap((manifest) => [
    ...(manifest.version === version ? [] : [`${manifest.name} is at ${manifest.version}`]),
    ...internal(manifest, all)
      .filter((name) => pins(manifest)[name] !== version)
      .map((name) => `${manifest.name} depends on ${name}@${pins(manifest)[name]}`),
  ])
}

/** A version with a dash in it, as 0.2.0-rc.1, is not the one `npm install` gives. */
export const distTag = (version: string) => (version.includes('-') ? 'next' : 'latest')

export function withVersion<Each extends Manifest>(
  manifest: Each,
  version: string,
  all: Manifest[],
): Each {
  const pinned = (dependencies: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(dependencies).map(([name, range]) => [
        name,
        all.some((each) => each.name === name) ? version : range,
      ]),
    )
  return {
    ...manifest,
    version,
    ...(manifest.dependencies && { dependencies: pinned(manifest.dependencies) }),
    ...(manifest.devDependencies && { devDependencies: pinned(manifest.devDependencies) }),
  }
}

function isOnNpm({ name, version }: Manifest): boolean {
  try {
    const found = execFileSync('npm', ['view', `${name}@${version}`, 'version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return found.trim() === version
  } catch {
    return false
  }
}

const npm = (...args: string[]) => execFileSync('npm', args, { cwd: root, stdio: 'inherit' })

const commands: Record<string, (argument?: string) => void> = {
  check(tag = '') {
    const problems = refuseTag(tag, manifests())
    if (problems.length > 0) {
      throw new Error([`${tag} cannot be released:`, ...problems].join('\n  '))
    }
    console.log(`${tag}: every package is at ${tag.slice(1)}`)
  },

  publish() {
    for (const manifest of inOrder(manifests())) {
      const named = `${manifest.name}@${manifest.version}`
      if (isOnNpm(manifest)) {
        console.log(`${named} is on npm already`)
        continue
      }
      npm(
        'publish',
        '--workspace',
        manifest.name,
        '--access',
        'public',
        '--tag',
        distTag(manifest.version),
      )
    }
  },

  version(version = '') {
    if (refuseTag(`v${version}`, []).length > 0)
      throw new Error(`${version} is not a version, as 0.2.0`)
    const all = manifests()
    for (const folder of folders()) {
      const manifest = withVersion(read(folder), version, all)
      writeFileSync(join(folder, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`)
    }
    const pubspec = join(root, 'packages/dart/pubspec.yaml')
    const contents = readFileSync(pubspec, 'utf8')
    writeFileSync(pubspec, contents.replace(/^version: .+$/m, `version: ${version}`))
    execFileSync('dart', ['pub', 'get'], { cwd: root, stdio: 'inherit' })
    npm('install', '--package-lock-only', '--no-audit', '--no-fund')
  },
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [name = '', argument] = process.argv.slice(2)
  const command = commands[name]
  if (!command) {
    console.error(`node scripts/release.ts ${Object.keys(commands).join('|')}`)
    process.exit(2)
  }
  try {
    command(argument)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }
}
