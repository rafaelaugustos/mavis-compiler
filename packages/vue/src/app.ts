import { existsSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import type * as ir from '@rafaelaugusto/typewing-ir'
import {
  AuthoredFile,
  createProject,
  declareShared,
  Models,
  recover,
  type Project,
  type SharedModel,
  type Typing,
} from '@rafaelaugusto/typewing-typescript'
import type ts from 'typescript'
import { componentName, draftComponent, finishComponent, type Draft } from './component.js'
import { sameRoom, SCREEN, type Room } from '@rafaelaugusto/typewing-ui'
import type { Sheet } from '@rafaelaugusto/typewing-ui'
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

function shownPath(root: string, path: string): string {
  return relative(root, path).split(sep).join('/')
}

function readUnit(root: string, path: string): Unit {
  const file = new AuthoredFile(shownPath(root, path), readFileSync(path, 'utf8'))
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

export interface LoweredApp {
  components: Lowered[]
  /** The models of the files that the components import their types from. */
  shared: SharedModel[]
}

/**
 * Lowers every component after the ones it shows, since it is lowered against what they declare.
 * What shows a refused component is left out there without a word: the refusal is said already.
 */
export function lowerApp(root: string, units: Unit[]): LoweredApp {
  const readable = (unit: Unit) => unit.source !== undefined && unit.diagnostics.length === 0
  const modules = units.map((unit) => ({
    path: virtualPath(unit.path),
    text: unit.source && readable(unit) ? unit.source.module.text : UNREADABLE,
  }))
  const project = createProject(modules)
  const models = new Models(project.checker)
  const written = new Set(modules.map(({ path }) => path))
  const shared = declareShared(typeFiles(root, project, models, written))
  const byPath = new Map(units.map((unit) => [unit.path, unit]))
  const drafted = new Map<Unit, Drafted | undefined>()
  /** Every draft after the ones it shows. */
  const drafts: Drafted[] = []

  const draft = (unit: Unit): Drafted | undefined => {
    if (drafted.has(unit)) return drafted.get(unit)
    drafted.set(unit, undefined)
    const { name, source, diagnostics } = unit
    if (name === undefined || !source || !readable(unit)) return undefined
    const shows = [...unit.imports].map(([local, path]) => {
      const shown = byPath.get(path)
      return [local, shown && draft(shown)] as const
    })
    const imported = new Map(
      shows.map(([local, shown]) => [local, shown?.isWhole ? shown.declared : undefined]),
    )
    const found = recover(diagnostics, () =>
      draftComponent(name, source, project, models, imported, diagnostics),
    )
    const isWhole = diagnostics.length === 0 && shows.every(([, shown]) => shown?.isWhole)
    const kept = found && {
      ...found,
      unit,
      sheet: source.sheet,
      isWhole,
      shows: shows.map(([, shown]) => shown),
    }
    drafted.set(unit, kept)
    if (kept) drafts.push(kept)
    return kept
  }

  for (const unit of units) draft(unit)
  const views = place(drafts)
  const whole = new Set<Drafted>()
  for (const each of drafts) {
    const isWhole =
      each.unit.diagnostics.length === 0 && each.shows.every((shown) => shown && whole.has(shown))
    if (isWhole) whole.add(each)
  }
  const lowered = new Map(
    drafts.flatMap((each) => {
      const component = views.get(each)
      return component ? [[each.unit, { component, isWhole: whole.has(each) }] as const] : []
    }),
  )
  return { components: units.flatMap((unit) => lowered.get(unit) ?? []), shared }
}

interface Drafted extends Draft {
  unit: Unit
  sheet: Sheet
  /** Whether nothing was refused in it or in what it shows, as far as its script and template go. */
  isWhole: boolean
  shows: (Drafted | undefined)[]
}

/** Where a component is shown, and what it is offered there. */
interface Shown {
  room: Room
  span: ir.Span
  diagnostics: ir.Diagnostic[]
}

/**
 * Gives the tags of every component their meaning, after those of the components that show it:
 * its views are laid out for the room they have there. A component that nothing shows is a
 * screen.
 */
function place(drafts: Drafted[]): Map<Drafted, ir.Component> {
  const shown = new Map<string, Shown[]>()
  const views = new Map<Drafted, ir.Component>()
  for (const each of drafts.toReversed()) {
    const { diagnostics } = each.unit
    const [first, ...others] = shown.get(each.declared.name) ?? []
    for (const other of others) {
      if (first && !sameRoom(first.room, other.room))
        other.diagnostics.push(elsewhere(each, first, other))
    }
    const component = finishComponent(each, {
      diagnostics,
      sheet: each.sheet,
      room: first?.room ?? SCREEN,
      isRoot: true,
      shows({ component, span }, room) {
        shown.set(component, [...(shown.get(component) ?? []), { room, span, diagnostics }])
      },
    })
    if (component) views.set(each, component)
    const kind = component?.view.kind
    if (kind !== 'screen' && kind !== 'navigation') continue
    for (const inside of first ? [first, ...others] : []) {
      inside.diagnostics.push({
        code: 'unsupported-page',
        message: `${each.declared.name} is a screen, which an app goes to and no component shows inside itself: going from one screen to another is not supported yet`,
        span: inside.span,
      })
    }
  }
  return views
}

function elsewhere({ declared }: Drafted, first: Shown, other: Shown): ir.Diagnostic {
  const { file, start } = first.span
  return {
    code: 'unsupported-layout',
    message: `${declared.name} is laid out for the room it has at ${file}:${start.line}:${start.column}, and it has another here: a component is shown in one kind of place for now`,
    span: other.span,
  }
}

/**
 * The files of the app that TypeScript read on its way from the components and that are not one
 * of them: where they import their types from.
 */
function typeFiles(
  root: string,
  { program, checker }: Project,
  models: Models,
  components: ReadonlySet<string>,
): [ts.SourceFile, Typing][] {
  return program
    .getSourceFiles()
    .filter(
      (source) =>
        !source.isDeclarationFile &&
        !components.has(source.fileName) &&
        !program.isSourceFileFromExternalLibrary(source),
    )
    .map((source) => {
      const file = new AuthoredFile(shownPath(root, source.fileName), source.text)
      const span = (node: ts.Node) => file.span(node.getStart(), node.getEnd())
      return [source, { checker, models, span }]
    })
}
