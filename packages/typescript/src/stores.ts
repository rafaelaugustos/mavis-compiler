import { basename, relative, sep } from 'node:path'
import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import ts from 'typescript'
import type { SharedFunctions } from './functions.js'
import { AuthoredFile } from './origin.js'
import { recover } from './refusal.js'
import { storedInitial } from './storage.js'
import { declaredSymbol, scriptDeclaration } from './symbols.js'
import { refuse, type Context } from './lower/context.js'
import { lowerExpression } from './lower/expression.js'
import { getterResult } from './lower/getter.js'
import type { Models } from './lower/models.js'
import { conform, lowerType } from './lower/type.js'
import type { Natives } from './native.js'

/** A ref or a computed value of a store, as every component reads it. */
export type Kept = ir.StateReference | ir.ComputedReference

const STORE =
  'A .ts file that holds state declares refs, computed values, functions and types, for now'
const SETUP_STORE =
  "A Pinia store is a setup store that declares refs, computed values and functions, and returns them, as in defineStore('cart', () => { const items = ref([]); return { items } })"

/** The function of `defineStore(id, () => { … })` that declares a Pinia store. */
type Setup = (ts.ArrowFunction | ts.FunctionExpression) & { body: ts.Block }

/**
 * The refs and computed values that `.ts` files declare at their top, which every component that
 * imports them shares. A file is read once, the first time a component reads one of them, and it
 * is one store, named after the file.
 */
export class Stores {
  readonly diagnostics: ir.Diagnostic[] = []
  /** The functions of the `.ts` files, which the computed values of a store may call. */
  shared: SharedFunctions | undefined
  private readonly files = new Map<ts.SourceFile, ir.Store | null>()
  private readonly kept = new Map<ts.VariableDeclaration, Kept>()
  private readonly named = new Map<string, ts.SourceFile>()
  private readonly lowering = new Set<ts.SourceFile>()
  private readonly adopted: ir.Store[] = []

  constructor(
    private readonly root: string,
    private readonly program: ts.Program,
    private readonly checker: ts.TypeChecker,
    private readonly models: Models,
    private readonly natives: Natives | undefined,
  ) {}

  /**
   * What a name stands for when it is a ref or a computed value of a store: null when the store
   * is refused, and undefined when the name is not one of a store.
   */
  of(node: ts.Node, evenRefused = false): Kept | null | undefined {
    const declaration = declaredSymbol(node, this.checker)?.valueDeclaration
    return declaration && this.declared(declaration, evenRefused)
  }

  /**
   * `items.value`, which reads a ref or a computed value of a store, and `cart.items`, which reads
   * one of a Pinia store.
   */
  read(node: ts.Node): Kept | null | undefined {
    if (!ts.isPropertyAccessExpression(node)) return undefined
    if (node.name.text === 'value') return this.of(node.expression)
    const member = this.member(node)
    return member && ts.isVariableDeclaration(member) ? this.declared(member) : undefined
  }

  /** `useCartStore`, the function that gives a Pinia store, when a node names one. */
  hook(node: ts.Node): Setup | undefined {
    const declaration = declaredSymbol(node, this.checker)?.valueDeclaration
    return declaration && ts.isVariableDeclaration(declaration)
      ? this.setupOf(declaration)
      : undefined
  }

  /** The Pinia store that a name holds, as `cart` does after `const cart = useCartStore()`. */
  instance(node: ts.Node): Setup | undefined {
    if (ts.isCallExpression(node))
      return node.arguments.length === 0 ? this.hook(node.expression) : undefined
    if (!ts.isIdentifier(node)) return undefined
    const declaration = scriptDeclaration(node, this.checker)
    const call = declaration && ts.isVariableDeclaration(declaration) && declaration.initializer
    return call && ts.isCallExpression(call) && call.arguments.length === 0
      ? this.hook(call.expression)
      : undefined
  }

  /** What `cart.items` or `cart.add` names: a ref, a computed value or a function of the store. */
  member(node: ts.PropertyAccessExpression): ts.Declaration | undefined {
    const setup = this.instance(node.expression)
    return setup && this.given(setup).get(node.name.text)
  }

  /** A ref or a computed value that a Pinia store gives under a name, as `storeToRefs` gives it. */
  givenRef(setup: Setup, name: string): Kept | null | undefined {
    const declaration = this.given(setup).get(name)
    return declaration && this.declared(declaration)
  }

  /** The path of vue-router, a store of its own that the app shows the screens of. */
  routing(span: ir.Span): ir.StateReference {
    const type: ir.Type = { kind: 'array', element: { kind: 'string' } }
    if (!this.adopted.some(({ name }) => name === ir.ROUTER_STORE))
      this.adopted.push({
        name: ir.ROUTER_STORE,
        state: [{ name: 'path', type, initial: { kind: 'array', elements: [], type }, span }],
        computed: [],
        span,
      })
    return { kind: 'state', name: 'path', store: ir.ROUTER_STORE, type }
  }

  /** Whether a name holds the router, as `router` does after `const router = useRouter()`. */
  isRouter(node: ts.Node): boolean {
    return this.routerCall(node) === 'useRouter'
  }

  /** `useRouter` or `useRoute` of vue-router, when a name holds what one gave. */
  routerCall(node: ts.Node): string | undefined {
    if (!ts.isIdentifier(node)) return undefined
    const declaration = scriptDeclaration(node, this.checker)
    const call = declaration && ts.isVariableDeclaration(declaration) && declaration.initializer
    return call && ts.isCallExpression(call) && call.arguments.length === 0
      ? this.imported(call.expression, 'vue-router')
      : undefined
  }

  /** `storeToRefs(cart)`, as Pinia gives the refs of a store. */
  refsOf(node: ts.Node): Setup | undefined {
    if (!ts.isCallExpression(node) || node.arguments.length !== 1) return undefined
    return this.imported(node.expression, 'pinia') === 'storeToRefs'
      ? this.instance(node.arguments[0]!)
      : undefined
  }

  /** What the function of a Pinia store returns, by the name a component reads it under. */
  private given(setup: Setup): Map<string, ts.Declaration> {
    const given = new Map<string, ts.Declaration>()
    const last = setup.body.statements.at(-1)
    const returned = last && ts.isReturnStatement(last) ? last.expression : undefined
    if (!returned || !ts.isObjectLiteralExpression(returned)) return given
    for (const property of returned.properties) {
      const symbol = ts.isShorthandPropertyAssignment(property)
        ? this.checker.getShorthandAssignmentValueSymbol(property)
        : ts.isPropertyAssignment(property) && ts.isIdentifier(property.initializer)
          ? this.checker.getSymbolAtLocation(property.initializer)
          : undefined
      const declaration = symbol?.valueDeclaration
      const isOwn =
        declaration &&
        (ts.isFunctionDeclaration(declaration)
          ? declaration.parent === setup.body
          : ts.isVariableDeclaration(declaration) &&
            declaration.parent.parent.parent === setup.body)
      if (isOwn && property.name && ts.isIdentifier(property.name))
        given.set(property.name.text, declaration)
    }
    return given
  }

  private declared(declaration: ts.Declaration, evenRefused = false): Kept | null | undefined {
    if (!ts.isVariableDeclaration(declaration)) return undefined
    const source = declaration.getSourceFile()
    const holder = declaration.parent.parent.parent
    const isTop =
      holder === source ||
      (ts.isBlock(holder) && this.setups(source).some((setup) => setup.body === holder))
    if (!isTop || !this.holdsState(source)) return undefined
    if (!this.files.has(source)) this.lower(source)
    const isRead = evenRefused || this.files.get(source) || this.lowering.has(source)
    return isRead ? this.kept.get(declaration) : null
  }

  /** The Pinia stores that a file defines. */
  private setups(source: ts.SourceFile): Setup[] {
    return source.statements.flatMap((statement) =>
      ts.isVariableStatement(statement)
        ? statement.declarationList.declarations.flatMap((declaration) => {
            const setup = this.setupOf(declaration)
            return setup ? [setup] : []
          })
        : [],
    )
  }

  private setupOf(declaration: ts.VariableDeclaration): Setup | undefined {
    const call = declaration.initializer
    if (!call || !ts.isCallExpression(call)) return undefined
    if (this.imported(call.expression, 'pinia') !== 'defineStore') return undefined
    const setup = call.arguments[1]
    const isSetup =
      setup !== undefined &&
      (ts.isArrowFunction(setup) || ts.isFunctionExpression(setup)) &&
      ts.isBlock(setup.body)
    return isSetup ? (setup as Setup) : undefined
  }

  /** `defineStore` and `storeToRefs` from `pinia`, or what else a module gives. */
  private imported(callee: ts.Expression, module: string): string | undefined {
    const specifier = this.checker.getSymbolAtLocation(callee)?.declarations?.[0]
    if (!specifier || !ts.isImportSpecifier(specifier)) return undefined
    const from = specifier.parent.parent.parent.moduleSpecifier
    if (!ts.isStringLiteral(from) || from.text !== module) return undefined
    return (specifier.propertyName ?? specifier.name).text
  }

  /** Every store read without a refusal, in the order they were reached. */
  get all(): ir.Store[] {
    const read = [...this.files.values()].filter((store): store is ir.Store => store !== null)
    return [...read, ...this.adopted]
  }

  /** The store of a React context, which its provider declares. */
  adopt(store: ir.Store): void {
    if (this.adopted.some(({ name }) => name === store.name)) {
      this.diagnostics.push({
        code: 'duplicate-store',
        message: `${store.name} is already the store of another context: rename its provider`,
        span: store.span,
      })
      return
    }
    this.adopted.push(store)
  }

  /** Where a node of a file of the app is, as diagnostics say it. */
  spans(source: ts.SourceFile): (node: ts.Node) => ir.Span {
    return this.context(source).span
  }

  /** Whether a `.ts` file of the app declares a ref or a computed value at its top. */
  private holdsState(source: ts.SourceFile): boolean {
    if (source.isDeclarationFile || this.program.isSourceFileDefaultLibrary(source)) return false
    if (!/\.m?ts$/.test(source.fileName) || source.fileName.includes('/node_modules/')) return false
    if (this.definesStore(source)) return true
    return source.statements.some(
      (statement) =>
        ts.isVariableStatement(statement) &&
        statement.declarationList.declarations.some(
          ({ initializer }) =>
            initializer !== undefined &&
            ts.isCallExpression(initializer) &&
            this.maker(initializer.expression) !== undefined,
        ),
    )
  }

  /** Whether a file calls `defineStore` of Pinia at its top. */
  private definesStore(source: ts.SourceFile): boolean {
    return source.statements.some(
      (statement) =>
        ts.isVariableStatement(statement) &&
        statement.declarationList.declarations.some(
          ({ initializer }) =>
            initializer !== undefined &&
            ts.isCallExpression(initializer) &&
            this.imported(initializer.expression, 'pinia') === 'defineStore',
        ),
    )
  }

  /** `ref` or `computed`, as Vue gives them. */
  private maker(callee: ts.Expression): 'ref' | 'computed' | undefined {
    const name = this.imported(callee, 'vue')
    return name === 'ref' || name === 'computed' ? name : undefined
  }

  private context(source: ts.SourceFile): Context {
    const path = relative(this.root, source.fileName).split(sep).join('/')
    const file = new AuthoredFile(path, source.text)
    return {
      program: this.program,
      checker: this.checker,
      models: this.models,
      natives: this.natives,
      shared: this.shared,
      stores: this,
      bindings: { read: () => undefined, function: () => undefined, emission: () => undefined },
      locals: new Map(),
      variables: new Map(),
      diagnostics: [],
      span: (node) => file.span(node.getStart(source), node.getEnd()),
    }
  }

  private lower(source: ts.SourceFile): void {
    this.files.set(source, null)
    this.lowering.add(source)
    const context = this.context(source)
    const fail = (node: ts.Node, message: string) =>
      context.diagnostics.push({ code: 'unsupported-store', message, span: context.span(node) })
    const pinia = this.definesStore(source)
    const setups = this.setups(source)
    const id =
      setups.length === 1 ? (setups[0]!.parent as ts.CallExpression).arguments[0] : undefined
    if (pinia) {
      if (setups.length !== 1 || !id || !ts.isStringLiteralLike(id))
        fail(source.statements[0] ?? source, SETUP_STORE)
      for (const statement of source.statements) {
        const isAside =
          ts.isImportDeclaration(statement) ||
          ts.isInterfaceDeclaration(statement) ||
          ts.isTypeAliasDeclaration(statement) ||
          (ts.isVariableStatement(statement) &&
            statement.declarationList.declarations.every((each) => this.setupOf(each)))
        if (!isAside) fail(statement, SETUP_STORE)
      }
    }
    const name = storeName(id && ts.isStringLiteralLike(id) ? id.text : source.fileName)
    const known = this.named.get(name)
    if (known) {
      fail(
        source.statements[0] ?? source,
        `${basename(known.fileName)} is already the store ${name}: rename one ${pinia ? 'id' : 'file'}`,
      )
    }
    this.named.set(name, source)
    const pending: { declaration: ts.VariableDeclaration; call: ts.CallExpression; kept: Kept }[] =
      []
    const body = pinia ? (setups[0]?.body.statements ?? []) : source.statements
    const refusal = pinia ? SETUP_STORE : STORE
    for (const statement of body) {
      if (pinia && statement === body.at(-1) && ts.isReturnStatement(statement)) continue
      const isAside =
        ts.isImportDeclaration(statement) ||
        ts.isFunctionDeclaration(statement) ||
        ts.isInterfaceDeclaration(statement) ||
        ts.isTypeAliasDeclaration(statement)
      if (isAside) continue
      const isConstant =
        ts.isVariableStatement(statement) &&
        (statement.declarationList.flags & ts.NodeFlags.Const) !== 0
      if (!isConstant) {
        fail(statement, refusal)
        continue
      }
      for (const declaration of statement.declarationList.declarations) {
        const call = declaration.initializer
        const made = call && ts.isCallExpression(call) ? this.maker(call.expression) : undefined
        if (!made || !call || !ts.isCallExpression(call) || !ts.isIdentifier(declaration.name)) {
          fail(declaration, refusal)
          continue
        }
        const held = this.checker.getTypeAtLocation(declaration.name)
        const value = held.getProperty('value')
        const type = recover(context.diagnostics, () =>
          lowerType(
            value ? this.checker.getTypeOfSymbolAtLocation(value, declaration.name) : held,
            declaration.name,
            context,
          ),
        )
        if (!type) continue
        const kind = made === 'ref' ? 'state' : 'computed'
        const kept: Kept = { kind, name: declaration.name.text, store: name, type }
        this.kept.set(declaration, kept)
        pending.push({ declaration, call, kept })
      }
    }
    const store: ir.Store = { name, state: [], computed: [], span: context.span(source) }
    for (const { declaration, call, kept } of pending) {
      recover(context.diagnostics, () => {
        const span = context.span(declaration.name)
        if (kept.kind === 'state') {
          const [written, ...more] = call.arguments
          if (!written || more.length > 0)
            throw refuse(context, call, 'unsupported-store', 'A ref needs one initial value')
          const { value: given, storageKey, secure } = storedInitial(written, context)
          const initially = { ...context, stores: undefined }
          const initial = conform(
            lowerExpression(given, initially, kept.type),
            kept.type,
            given,
            context,
          )
          store.state.push({
            ...(storageKey && { storageKey }),
            ...(secure && { secure }),
            name: kept.name,
            type: kept.type,
            initial,
            span,
          })
          return
        }
        const result = getterResult(call.arguments[0])
        if (!result || call.arguments.length !== 1) {
          throw refuse(
            context,
            call,
            'unsupported-store',
            'A computed value takes a function that only returns an expression',
          )
        }
        const value = conform(
          lowerExpression(result, context, kept.type),
          kept.type,
          result,
          context,
        )
        store.computed.push({ name: kept.name, type: kept.type, value, span })
      })
    }
    this.lowering.delete(source)
    this.diagnostics.push(...context.diagnostics)
    if (context.diagnostics.length === 0) this.files.set(source, store)
  }
}

/** `cart.ts` is the store `CartStore`, and `user-session.ts` is `UserSessionStore`. */
function storeName(fileName: string): string {
  const stem = basename(fileName).replace(/\.m?ts$/, '')
  const words = stem.split(/[^A-Za-z0-9]+/).filter(Boolean)
  const name = words.map((word) => word[0]!.toUpperCase() + word.slice(1)).join('')
  return `${/^[0-9]/.test(name) ? 'Store' : ''}${name}Store`
}

/** A ref or a computed value of a store that a node reads, or a refusal when its store is refused. */
export function storeRead(node: ts.Node, context: Context): Kept | undefined {
  const found = context.stores?.read(node)
  if (found !== null) return found
  throw refuse(
    context,
    node,
    'refused-store',
    `${node.getText()} cannot be read: the file that declares it is refused`,
  )
}
