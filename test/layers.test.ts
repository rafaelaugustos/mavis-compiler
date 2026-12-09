import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const packages = fileURLToPath(new URL('../packages/', import.meta.url))

const allowed: Record<string, string[]> = {
  ir: [],
  typescript: ['ir'],
  'nativescript-vue': ['ir', 'typescript'],
  swiftui: ['ir'],
  compiler: ['ir', 'nativescript-vue', 'swiftui'],
  'create-typewing': [],
}

function sources(directory: string): string[] {
  return readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts'))
    .map((file) => join(directory, file))
}

function imports(file: string): string[] {
  const found = readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)
  return [...found].map((match) => match[1]!)
}

it('knows every package', () => {
  expect(readdirSync(packages).sort()).toEqual(Object.keys(allowed).sort())
})

const manifest = (folder: string) =>
  JSON.parse(readFileSync(join(packages, folder, 'package.json'), 'utf8'))

/** The folder of the package that a specifier imports, when it is one of these. */
function folderOf(specifier: string): string[] {
  return readdirSync(packages).filter((folder) => {
    const { name } = manifest(folder)
    return specifier === name || specifier.startsWith(`${name}/`)
  })
}

it.each(Object.entries(allowed))('%s imports only the packages below it', (name, below) => {
  const used = sources(join(packages, name, 'src'))
    .flatMap(imports)
    .flatMap(folderOf)
  expect([...new Set(used)].sort()).toEqual([...below].sort())

  const declared = Object.keys(manifest(name).dependencies ?? {}).flatMap(folderOf)
  expect(declared.sort()).toEqual([...below].sort())
})

it('keeps the Vue syntax and the NativeScript elements apart', () => {
  const frontend = join(packages, 'nativescript-vue', 'src')
  const crossing = ['vue', 'elements'].flatMap((side) => {
    const other = side === 'vue' ? 'elements' : 'vue'
    return sources(join(frontend, side))
      .filter((file) => imports(file).some((specifier) => specifier.includes(`/${other}/`)))
      .map((file) => relative(frontend, file))
  })
  expect(crossing).toEqual([])
})
