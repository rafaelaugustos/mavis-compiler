import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import ts from 'typescript'
import { recover } from '../refusal.js'
import { refuse, type Typing } from './context.js'
import { lowerType } from './type.js'

export type TypeDeclaration = ts.InterfaceDeclaration | ts.TypeAliasDeclaration

export function isTypeDeclaration(statement: ts.Statement): statement is TypeDeclaration {
  return ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)
}

/** A model, declared before the types of its fields are read, since they may be models too. */
export interface PendingModel {
  model: ir.Model
  type: ts.Type
  declaration: ts.Node
}

/** `owner` is what the properties of the type are written in, which is how the model is found. */
export function declareModel(
  name: string,
  owner: ts.Node,
  type: ts.Type,
  declaration: ts.Node,
  context: Typing,
): PendingModel {
  if (context.models.owns(name)) {
    throw refuse(context, declaration, 'unsupported-type', `Two kinds of object are named ${name}`)
  }
  const model: ir.Model = { name, fields: [], span: context.span(declaration) }
  context.models.declare(owner, type, model)
  return { model, type, declaration }
}

/** An interface, or a type written as an object, is a model. Any other type is only a name. */
export function declareType(statement: TypeDeclaration, context: Typing): PendingModel | undefined {
  const unsupported = (message: string) =>
    refuse(context, statement.name, 'unsupported-type', message)
  if (statement.typeParameters) throw unsupported('Generic types are not supported yet')
  const type = context.checker.getTypeAtLocation(statement.name)
  if (ts.isTypeAliasDeclaration(statement)) {
    if (!ts.isTypeLiteralNode(statement.type)) return undefined
    return declareModel(statement.name.text, statement.type, type, statement, context)
  }
  if (statement.heritageClauses) {
    throw unsupported('An interface that extends another is not supported yet')
  }
  return declareModel(statement.name.text, statement, type, statement, context)
}

export function readFields(
  { type, declaration }: PendingModel,
  context: Typing,
  diagnostics: ir.Diagnostic[],
): ir.Field[] {
  const { checker } = context
  return checker.getPropertiesOfType(type).flatMap((property) => {
    const written = property.declarations?.[0] ?? declaration
    const unsupported = (message: string) => refuse(context, written, 'unsupported-type', message)
    const field = (): ir.Field => {
      if (property.flags & ts.SymbolFlags.Optional) {
        throw unsupported('A field that may be missing is not supported yet')
      }
      if (!(property.flags & ts.SymbolFlags.Property)) {
        throw unsupported('An object can only hold values in its fields for now')
      }
      return {
        name: property.name,
        type: lowerType(checker.getTypeOfSymbol(property), written, context),
      }
    }
    return recover(diagnostics, () => [field()]) ?? []
  })
}

/** A model that components share, with what was refused in it, which only matters once it is used. */
export interface SharedModel {
  model: ir.Model
  diagnostics: ir.Diagnostic[]
}

/**
 * The models of the files that components import their types from. Whatever else such a file
 * holds is left alone here: a component that imports it is refused where it does.
 */
export function declareShared(sources: [ts.SourceFile, Typing][]): SharedModel[] {
  const declared = sources.flatMap(([source, context]) =>
    source.statements.filter(isTypeDeclaration).map((statement) => {
      const diagnostics: ir.Diagnostic[] = []
      const pending = recover(diagnostics, () => declareType(statement, context))
      return { statement, pending, context, diagnostics }
    }),
  )
  return declared.flatMap(({ statement, pending, context, diagnostics }) => {
    if (pending) pending.model.fields = readFields(pending, context, diagnostics)
    if (!pending && diagnostics.length === 0) return []
    const unread = { name: statement.name.text, fields: [], span: context.span(statement) }
    return [{ model: pending?.model ?? unread, diagnostics }]
  })
}

/**
 * The shared models that components hold, themselves or in a field of another model. One that
 * a component hides behind a model of its own is not one it holds.
 */
export function reached(shared: SharedModel[], components: ir.Component[]): SharedModel[] {
  const named = (types: ir.Type[]) => types.flatMap((type) => ir.modelOf(type) ?? [])
  const pending = components.flatMap((component) => {
    const own = new Set(component.models.map(({ name }) => name))
    return named(ir.types(component)).filter((name) => !own.has(name))
  })
  const names = new Set<string>()
  for (const name of pending) {
    if (names.has(name)) continue
    names.add(name)
    for (const { model } of shared) {
      if (model.name === name) pending.push(...named(model.fields.map(({ type }) => type)))
    }
  }
  return shared.filter(({ model }) => names.has(model.name))
}
