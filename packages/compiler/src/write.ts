import { createHash } from 'node:crypto'
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { Diagnostic, OutputFile } from '@rafaelaugusto/typewing-ir'
import { compile, type CompileOptions } from './compile.js'

/** The directory inside an output directory where each build records the files it wrote. */
export const RECORDS = '.typewing'
const VERSION = 1

export interface Written {
  created: string[]
  changed: string[]
  removed: string[]
  unchanged: string[]
}

export interface Built {
  diagnostics: Diagnostic[]
  /** What the build did to the output directory. A build with diagnostics touches nothing. */
  written?: Written
}

export function build(options: CompileOptions, out: string): Built {
  const { files, diagnostics } = compile(options)
  if (diagnostics.length > 0) return { diagnostics }
  return { diagnostics, written: writeOutput(out, outputScope(options), files) }
}

/**
 * The name a build records its files under. An app is known by its name, target and platform,
 * and sources without an app by their target, platform and entry files.
 */
export function outputScope({
  root,
  files,
  app,
  target = 'swiftui',
  platform = 'mobile',
}: CompileOptions): string {
  const destination = `${target}.${platform}`
  if (app) return `${app.name}.${destination}`
  const entries = files.map((file) => relative(root, resolve(root, file)).split(sep).join('/'))
  const hash = createHash('sha256').update(entries.sort().join('\n')).digest('hex')
  return `sources.${destination}.${hash.slice(0, 8)}`
}

/**
 * Writes the files whose bytes differ from the ones on disk, and removes the files that the last
 * build of the scope recorded and this one no longer produces, with the directories that leaves
 * empty. A file that another scope in the same directory records is kept.
 */
export function writeOutput(out: string, scope: string, files: readonly OutputFile[]): Written {
  const records = join(out, RECORDS)
  const record = `${scope}.json`
  const produced = new Set(files.map(({ path }) => path))
  const claimed = new Set(
    others(records, record).flatMap((name) => recorded(out, join(records, name))),
  )
  const written: Written = { created: [], changed: [], removed: [], unchanged: [] }
  for (const path of recorded(out, join(records, record))) {
    if (!produced.has(path) && !claimed.has(path) && remove(join(out, path))) {
      written.removed.push(path)
    }
  }
  prune(out, written.removed)
  for (const file of files) written[write(join(out, file.path), file)].push(file.path)
  const manifest = { version: VERSION, files: [...produced] }
  write(join(records, record), { path: record, contents: `${JSON.stringify(manifest, null, 2)}\n` })
  return written
}

function write(path: string, file: OutputFile): 'created' | 'changed' | 'unchanged' {
  const bytes = Buffer.from(file.contents, file.encoding ?? 'utf8')
  const found = statSync(path, { throwIfNoEntry: false })
  if (found?.isFile() && found.size === bytes.length && readFileSync(path).equals(bytes)) {
    if (!file.executable || executable(found.mode)) return 'unchanged'
    chmodSync(path, 0o755)
    return 'changed'
  }
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, bytes)
  if (file.executable) chmodSync(path, 0o755)
  return found ? 'changed' : 'created'
}

function executable(mode: number): boolean {
  return process.platform === 'win32' || (mode & 0o111) === 0o111
}

function others(records: string, record: string): string[] {
  try {
    return readdirSync(records).filter((name) => name.endsWith('.json') && name !== record)
  } catch {
    return []
  }
}

/** The files a manifest lists, leaving out any path that does not stay inside the output. */
function recorded(out: string, manifest: string): string[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(manifest, 'utf8'))
  } catch {
    return []
  }
  if (typeof parsed !== 'object' || parsed === null) return []
  if (!('version' in parsed) || parsed.version !== VERSION) return []
  if (!('files' in parsed) || !Array.isArray(parsed.files)) return []
  return parsed.files.filter(
    (path): path is string => typeof path === 'string' && generated(out, path),
  )
}

function generated(out: string, path: string): boolean {
  const parts = path.split(/[\\/]/)
  if (isAbsolute(path) || parts[0] === RECORDS) return false
  if (parts.some((part) => part === '' || part === '.' || part === '..')) return false
  return inside(resolve(out), resolve(out, path))
}

function inside(directory: string, path: string): boolean {
  const between = relative(directory, path)
  return (
    between !== '' && between !== '..' && !between.startsWith(`..${sep}`) && !isAbsolute(between)
  )
}

function remove(path: string): boolean {
  try {
    if (lstatSync(path).isDirectory()) return false
    unlinkSync(path)
    return true
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    if (code === 'ENOENT' || code === 'ENOTDIR') return false
    throw error
  }
}

function prune(out: string, removed: readonly string[]): void {
  const top = resolve(out)
  for (const path of removed) {
    let directory = dirname(resolve(top, path))
    while (inside(top, directory)) {
      try {
        rmdirSync(directory)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') break
      }
      directory = dirname(directory)
    }
  }
}
