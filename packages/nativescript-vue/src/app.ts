import { existsSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import type * as ir from '@typewing/ir'
import { AuthoredFile, createProject, recover } from '@typewing/typescript'
import { componentName, lowerComponent } from './component.js'
import { virtualPath } from './vue/component.js'
import { readSource, type Source } from './vue/source.js'
import { UNREADABLE } from './vue/virtual.js'

/** One file of an app, with what was refused in it. */
export interface Unit {
  path: string
  file: AuthoredFile
  name: string | undefined
  source: Source | undefined
  /** The files of the components that its script imports, by the name it gives each. */
  imports: Map<string, string>
  diagnostics: ir.Diagnostic[]
}

/** The files given and, from one to the next, every component that they import. */
export function readApp(root: string, files: string[]): Unit[] {
  const units = new Map<string, Unit>()
  const pending = [...files]
  for (const path of pending) {
    if (units.has(path)) continue
    const unit = readUnit(root, path)
    units.set(path, unit)
    pending.push(...unit.imports.values())
  }
  const all = [...units.values()]
  refuseHomonyms(all)
  refuseCircles(all, units)
  return all
}

function readUnit(root: string, path: string): Unit {
  const shown = relative(root, path).split(sep).join('/')
  const file = new AuthoredFile(shown, readFileSync(path, 'utf8'))
  const diagnostics: ir.Diagnostic[] = []
  const name = recover(diagnostics, () => componentName(file))
  const source = recover(diagnostics, () => readSource(file, path, diagnostics))
  const imports = new Map<string, string>()
  for (const imported of source?.outline.components ?? []) {
    const from = resolve(dirname(path), imported.from)
    if (existsSync(from)) {
      imports.set(imported.name, from)
    } else {
      diagnostics.push({
        code: 'missing-component',
        message: `${imported.from} was not found`,
        span: imported.span,
      })
    }
  }
  return { path, file, name, source, imports, diagnostics }
}

/** A component is known by its name, in the module and in what a target makes of it. */
function refuseHomonyms(units: Unit[]): void {
  const first = new Map<string, Unit>()
  for (const unit of units) {
    const other = unit.name === undefined ? undefined : first.get(unit.name)
    if (unit.name !== undefined && !other) first.set(unit.name, unit)
    if (!other) continue
    unit.diagnostics.push({
      code: 'duplicate-component',
      message: `${other.file.path} is already the component named ${unit.name}`,
      span: unit.file.span(0, 0),
    })
  }
}

function refuseCircles(units: Unit[], byPath: ReadonlyMap<string, Unit>): void {
  const settled = new Set<Unit>()
  const visit = (unit: Unit, above: Unit[]): void => {
    if (settled.has(unit)) return
    for (const path of unit.imports.values()) {
      const imported = byPath.get(path)
      if (!imported) continue
      if (imported !== unit && !above.includes(imported)) {
        visit(imported, [...above, unit])
        continue
      }
      const written = unit.source?.outline.components.find(
        ({ from }) => resolve(dirname(unit.path), from) === path,
      )
      unit.diagnostics.push({
        code: 'unsupported-import',
        message: 'Components that show each other in a circle are not supported yet',
        span: written?.span ?? unit.file.span(0, 0),
      })
    }
    settled.add(unit)
  }
  for (const unit of units) visit(unit, [])
}

/** A component as far as it could be lowered, and whether nothing was refused on the way. */
export interface Lowered {
  component: ir.Component
  /** False as well when a component that it shows was refused. */
  isWhole: boolean
}

/**
 * Lowers every component after the ones it shows, since it is lowered against what they declare.
 * What shows a refused component is left out there without a word: the refusal is said already.
 */
export function lowerApp(units: Unit[]): Lowered[] {
  const readable = (unit: Unit) => unit.source !== undefined && unit.diagnostics.length === 0
  const project = createProject(
    units.map((unit) => ({
      path: virtualPath(unit.path),
      text: unit.source && readable(unit) ? unit.source.module.text : UNREADABLE,
    })),
  )
  const byPath = new Map(units.map((unit) => [unit.path, unit]))
  const lowered = new Map<Unit, Lowered | undefined>()

  const lower = (unit: Unit): Lowered | undefined => {
    if (lowered.has(unit)) return lowered.get(unit)
    lowered.set(unit, undefined)
    const { name, source, diagnostics } = unit
    if (name === undefined || !source || !readable(unit)) return undefined
    const imported = new Map(
      [...unit.imports].map(([local, path]) => {
        const shown = byPath.get(path)
        const found = shown && lower(shown)
        return [local, found?.isWhole ? found.component : undefined] as const
      }),
    )
    const component = recover(diagnostics, () =>
      lowerComponent(name, source, project, imported, diagnostics),
    )
    const isWhole = diagnostics.length === 0 && [...imported.values()].every(Boolean)
    const found = component && { component, isWhole }
    lowered.set(unit, found)
    return found
  }

  return units.flatMap((unit) => lower(unit) ?? [])
}
