import { relative, sep } from 'node:path'
import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import ts from 'typescript'
import { refuse, type Context, type Typing } from './lower/context.js'
import type { Models } from './lower/models.js'
import { lowerType } from './lower/type.js'
import { AuthoredFile } from './origin.js'
import { recover } from './refusal.js'

export const NATIVE_MODULE = '@rafaelaugusto/mavis-compiler/native'

const MAKERS: Readonly<Record<string, ir.Native['kind']>> = {
  nativeView: 'view',
  nativeFunction: 'function',
}

interface Declared {
  kind: ir.Native['kind']
  declaration: ts.VariableDeclaration & { name: ts.Identifier }
  call: ts.CallExpression
}

/** What a name is imported as from the native module, if it is imported from there. */
function importedName(node: ts.Node, checker: ts.TypeChecker): string | undefined {
  const specifier = checker.getSymbolAtLocation(node)?.declarations?.[0]
  if (!specifier || !ts.isImportSpecifier(specifier)) return undefined
  const from = specifier.parent.parent.parent.moduleSpecifier
  if (!ts.isStringLiteral(from) || from.text !== NATIVE_MODULE) return undefined
  return (specifier.propertyName ?? specifier.name).text
}

function makerOf(callee: ts.Expression, checker: ts.TypeChecker): ir.Native['kind'] | undefined {
  const name = importedName(callee, checker)
  return name === undefined ? undefined : MAKERS[name]
}

/** Whether a member is written with the Slot type of the native module. */
function isSlot(member: ts.Symbol, checker: ts.TypeChecker): boolean {
  const written = member.valueDeclaration
  if (!written || !ts.isPropertySignature(written) || !written.type) return false
  const type = written.type
  return ts.isTypeReferenceNode(type) && importedName(type.typeName, checker) === 'Slot'
}

/** The declaration that a name stands for, where it is made with nativeView or nativeFunction. */
function declared(node: ts.Node, checker: ts.TypeChecker): Declared | undefined {
  let symbol = checker.getSymbolAtLocation(node)
  if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
  const declaration = symbol?.valueDeclaration
  if (!declaration || !ts.isVariableDeclaration(declaration)) return undefined
  if (!ts.isIdentifier(declaration.name)) return undefined
  const call = declaration.initializer
  if (!call || !ts.isCallExpression(call)) return undefined
  const kind = makerOf(call.expression, checker)
  return kind && { kind, declaration: declaration as Declared['declaration'], call }
}

/**
 * The natives of an app, each read once from the file that declares it, whichever component
 * reaches it first. A refused declaration is said once, where it is written.
 */
export class Natives {
  readonly diagnostics: ir.Diagnostic[] = []
  private readonly read = new Map<ts.VariableDeclaration, ir.Native | undefined>()
  private readonly named = new Map<string, ir.Native>()

  constructor(
    private readonly root: string,
    private readonly checker: ts.TypeChecker,
    private readonly models: Models,
  ) {}

  /** What a name stands for: a native, null for a native that is refused, or undefined. */
  of(node: ts.Node): ir.Native | null | undefined {
    const found = declared(node, this.checker)
    if (!found) return undefined
    if (!this.read.has(found.declaration)) {
      const native = recover(this.diagnostics, () => this.lower(found))
      this.read.set(found.declaration, native)
      if (native) this.named.set(native.name, native)
    }
    return this.read.get(found.declaration) ?? null
  }

  /** Every native read without a refusal, in the order they were reached. */
  get all(): ir.Native[] {
    return [...this.named.values()]
  }

  private lower({ kind, declaration, call }: Declared): ir.Native {
    const source = declaration.getSourceFile()
    const path = relative(this.root, source.fileName).split(sep).join('/')
    const file = new AuthoredFile(path, source.text)
    const typing: Typing = {
      checker: this.checker,
      models: this.models,
      span: (node) => file.span(node.getStart(source), node.getEnd()),
    }
    const name = declaration.name.text
    const maker = kind === 'view' ? 'nativeView' : 'nativeFunction'
    const [written, ...more] = call.typeArguments ?? []
    if (!written || more.length || call.arguments.length) {
      const what = kind === 'view' ? 'the type of its props' : 'the type of the function'
      throw refuse(typing, call, 'invalid-native', `${maker} takes ${what}, and no arguments`)
    }
    const other = this.named.get(name)
    if (other) {
      throw refuse(
        typing,
        declaration.name,
        'duplicate-native',
        `${other.span.file} already declares a native named ${name}`,
      )
    }
    const span = typing.span(declaration.name)
    const type = this.checker.getTypeFromTypeNode(written)
    if (kind === 'function') return { kind, name, ...this.signature(type, written, typing), span }
    if (!/^[A-Z]/.test(name)) {
      throw refuse(
        typing,
        declaration.name,
        'unsupported-name',
        `${name} cannot name a native view: it has to start with a capital letter`,
      )
    }
    return { kind, name, ...this.members(type, written, typing), span }
  }

  /** Its props, and the callbacks among them, which are its events. */
  private members(
    type: ts.Type,
    written: ts.TypeNode,
    typing: Typing,
  ): Pick<ir.NativeView, 'props' | 'events' | 'slots'> {
    const props: ir.Prop[] = []
    const events: ir.Event[] = []
    const slots: ir.SlotDeclaration[] = []
    for (const member of this.checker.getPropertiesOfType(type)) {
      const node = member.valueDeclaration ?? written
      const span = typing.span(node)
      if (isSlot(member, this.checker)) {
        const name = member.name === 'children' ? ir.DEFAULT_SLOT : member.name
        slots.push({ name, fallback: false, span })
        continue
      }
      const held = this.checker.getNonNullableType(
        this.checker.getTypeOfSymbolAtLocation(member, node),
      )
      const [callback, ...overloads] = held.getCallSignatures()
      if (!callback) {
        const optional = member.flags & ts.SymbolFlags.Optional ? { optional: true as const } : {}
        props.push({ name: member.name, type: lowerType(held, node, typing), ...optional, span })
        continue
      }
      if (overloads.length || !/^on[A-Z]/.test(member.name)) {
        throw refuse(
          typing,
          node,
          'unsupported-native',
          `A callback of a native view is named on and its event, as in onChange, and has one signature`,
        )
      }
      const { parameters, result } = this.signature(held, node, typing)
      if (result) {
        throw refuse(typing, node, 'unsupported-native', `${member.name} gives nothing back`)
      }
      events.push({ name: member.name[2]!.toLowerCase() + member.name.slice(3), parameters, span })
    }
    return { props, events, ...(slots.length > 0 && { slots }) }
  }

  private signature(
    type: ts.Type,
    node: ts.Node,
    typing: Typing,
  ): Pick<ir.NativeFunction, 'parameters' | 'result' | 'async'> {
    const [signature, ...overloads] = type.getCallSignatures()
    if (!signature || overloads.length) {
      throw refuse(
        typing,
        node,
        'invalid-native',
        'A native function is declared with one signature',
      )
    }
    const parameters = signature.getParameters().map((parameter) => {
      const written = parameter.valueDeclaration
      if (
        !written ||
        !ts.isParameter(written) ||
        written.questionToken ||
        written.dotDotDotToken ||
        written.initializer ||
        !ts.isIdentifier(written.name)
      ) {
        throw refuse(
          typing,
          written ?? node,
          'unsupported-native',
          'A native function takes named, required parameters',
        )
      }
      const held = this.checker.getTypeOfSymbolAtLocation(parameter, written)
      return { name: parameter.name, type: lowerType(held, written, typing) }
    })
    const returned = signature.getReturnType()
    const isAsync = returned.getSymbol()?.name === 'Promise'
    const given = isAsync ? (this.checker.getAwaitedType(returned) ?? returned) : returned
    const later = isAsync ? { async: true as const } : {}
    if (given.flags & (ts.TypeFlags.Void | ts.TypeFlags.Undefined))
      return { parameters, result: undefined, ...later }
    return { parameters, result: lowerType(given, node, typing), ...later }
  }
}

/** The native function that a call calls, if it calls one. */
export function nativeCalled(
  node: ts.CallExpression,
  context: Pick<Context, 'natives' | 'span'>,
  awaited = false,
): ir.NativeFunction | undefined {
  const native = context.natives?.of(node.expression)
  if (native === undefined) return undefined
  if (native === null) {
    throw refuse(
      context,
      node.expression,
      'refused-native',
      `${node.expression.getText()} cannot be called: its declaration is refused`,
    )
  }
  if (native.kind === 'view') {
    throw refuse(
      context,
      node,
      'unsupported-expression',
      `${native.name} is a native view: show it among the views`,
    )
  }
  if (native.async && !awaited) {
    throw refuse(
      context,
      node,
      'unsupported-expression',
      `${native.name} finishes later: await it in an async function`,
    )
  }
  return native
}

/** Whether a function is async, which it may be to await natives, giving nothing back. */
export function isAsyncFunction(
  node: ts.FunctionLikeDeclaration,
  context: Pick<Context, 'checker' | 'span'>,
): boolean {
  const isAsync = ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword)
  if (!isAsync) return false
  const signature = context.checker.getSignatureFromDeclaration(node)
  const returned = signature && context.checker.getReturnTypeOfSignature(signature)
  const given = returned && context.checker.getAwaitedType(returned)
  if (!given || !(given.flags & (ts.TypeFlags.Void | ts.TypeFlags.Undefined))) {
    throw refuse(
      context,
      node,
      'unsupported-function',
      'An async function awaits natives and gives nothing back, for now',
    )
  }
  return true
}

/** The native function that an awaited call calls, where natives are awaited. */
export function nativeAwaited(
  node: ts.AwaitExpression,
  context: Pick<Context, 'natives' | 'span' | 'async'>,
): { call: ts.CallExpression; native: ir.NativeFunction } {
  let call: ts.Expression = node.expression
  while (ts.isParenthesizedExpression(call)) call = call.expression
  const native = ts.isCallExpression(call) ? nativeCalled(call, context, true) : undefined
  if (!native || !ts.isCallExpression(call) || !native.async) {
    throw refuse(
      context,
      node,
      'unsupported-expression',
      'Only a call to a native function that finishes later is awaited, for now',
    )
  }
  if (!context.async) {
    throw refuse(context, node, 'unsupported-expression', 'await is written in an async function')
  }
  return { call, native }
}
