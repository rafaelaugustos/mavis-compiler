import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import type { Draft, Imported } from '@rafaelaugusto/mavis-compiler-frontend'
import {
  conform,
  declareLocal,
  declareModel,
  declareType,
  getterResult,
  isTypeDeclaration,
  lowerBody,
  lowerExpression,
  lowerType,
  readFields,
  refuse,
  supportedType,
  storedInitial,
  HTTP_MODULE,
  STORAGE_MODULE,
  type Context,
  type PendingModel,
  type Signature,
  isAsyncFunction,
  awaitedResult,
  namedFunction,
} from '@rafaelaugusto/mavis-compiler-typescript'
import ts from 'typescript'
import { ReactBindings, imported, UI } from './bindings.js'
import { render } from './jsx.js'
import { importsContext, provided, type Provided } from './context.js'

type FunctionNode = ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression
const isFunction = (node: ts.Node | undefined): node is FunctionNode =>
  !!node &&
  (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node))
const has = (node: FunctionNode, kind: ts.SyntaxKind) =>
  node.modifiers?.some((m) => m.kind === kind)
const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node

function componentFunction(
  source: ts.SourceFile,
  imports: Imported,
  sheets: ReadonlySet<string>,
  context: Context,
): FunctionNode {
  let fn: FunctionNode | undefined
  let defining: ts.Statement | undefined
  const declarations = new Map<string, { fn: FunctionNode; owner: ts.Statement }>()
  for (const s of source.statements) {
    if (ts.isFunctionDeclaration(s)) {
      if (has(s, ts.SyntaxKind.DefaultKeyword)) {
        fn = s
        defining = s
      }
      if (s.name) declarations.set(s.name.text, { fn: s, owner: s })
    } else if (
      ts.isVariableStatement(s) &&
      s.declarationList.declarations.length === 1 &&
      s.declarationList.flags & ts.NodeFlags.Const
    ) {
      const d = s.declarationList.declarations[0]!
      if (ts.isIdentifier(d.name) && isFunction(d.initializer))
        declarations.set(d.name.text, { fn: d.initializer, owner: s })
    }
  }
  const exported = source.statements.find(ts.isExportAssignment)
  if (exported && !exported.isExportEquals) {
    const value = unwrap(exported.expression)
    if (isFunction(value)) {
      fn = value
      defining = exported
    } else if (ts.isIdentifier(value)) {
      const d = declarations.get(value.text)
      fn = d?.fn
      defining = d?.owner
    }
  }
  for (const s of source.statements) {
    if (s === defining || s === exported || isTypeDeclaration(s) || ts.isEmptyStatement(s)) continue
    if (ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)) {
      const from = s.moduleSpecifier.text,
        c = s.importClause
      if (
        from === 'react' ||
        from === UI ||
        from === STORAGE_MODULE ||
        from === HTTP_MODULE ||
        c?.isTypeOnly ||
        (!c && sheets.has(from)) ||
        (c?.name && imports.has(c.name.text))
      )
        continue
      if (
        c?.namedBindings &&
        ts.isNamedImports(c.namedBindings) &&
        !c.name &&
        c.namedBindings.elements.every((e) => {
          const sym = context.checker.getSymbolAtLocation(e.name)
          return (
            e.isTypeOnly ||
            (sym && !(context.checker.getAliasedSymbol(sym).flags & ts.SymbolFlags.Value)) ||
            context.natives?.of(e.name) !== undefined ||
            context.shared?.of(e.name) !== undefined ||
            importsContext(e.name, context.checker)
          )
        })
      )
        continue
    }
    throw refuse(
      context,
      s,
      'unsupported-declaration',
      'A TSX file contains one default function component, its imports and type declarations',
    )
  }
  if (
    !fn ||
    !fn.body ||
    fn.typeParameters ||
    fn.asteriskToken ||
    has(fn, ts.SyntaxKind.AsyncKeyword)
  )
    throw refuse(
      context,
      source,
      'unsupported-component',
      'Export a synchronous React function component as the default export',
    )
  return fn
}

function declareProps(
  fn: FunctionNode,
  bindings: ReactBindings,
  c: Context,
  out: Omit<ir.Component, 'view'>,
) {
  const [param, extra] = fn.parameters
  if (!param) return
  if (extra || param.initializer || param.dotDotDotToken || param.questionToken)
    throw refuse(
      c,
      param,
      'unsupported-props',
      'A function component takes one required props object',
    )
  const type = c.checker.getTypeAtLocation(param)
  for (const p of c.checker.getPropertiesOfType(type)) {
    const decl = p.valueDeclaration ?? p.declarations?.[0] ?? param
    const span = c.span(decl.getSourceFile() === param.getSourceFile() ? decl : param)
    const pt = c.checker.getTypeOfSymbolAtLocation(p, param)
    const [signature] = pt.getCallSignatures()
    if (
      p.flags & ts.SymbolFlags.Optional &&
      (signature || c.checker.getNonNullableType(pt).getCallSignatures().length)
    )
      throw refuse(c, param, 'unsupported-props', 'A callback prop must be required')
    if (signature) {
      if (
        !/^on[A-Z]/.test(p.name) ||
        pt.getCallSignatures().length !== 1 ||
        !(signature.getReturnType().flags & ts.TypeFlags.Void)
      )
        throw refuse(
          c,
          param,
          'unsupported-events',
          'A callback prop is named onEvent and returns void',
        )
      const parameters = signature.parameters.map((sym): ir.Parameter => {
        const d = sym.valueDeclaration
        if (
          !d ||
          !ts.isParameter(d) ||
          !ts.isIdentifier(d.name) ||
          d.dotDotDotToken ||
          d.questionToken ||
          d.initializer
        )
          throw refuse(
            c,
            param,
            'unsupported-events',
            'A callback takes named, required parameters',
          )
        return {
          name: sym.name,
          type: lowerType(c.checker.getTypeOfSymbolAtLocation(sym, param), param, c),
        }
      })
      const event = { name: p.name[2]!.toLowerCase() + p.name.slice(3), parameters, span }
      bindings.callbacks.set(p.name, event)
      out.events.push(event)
    } else {
      const kind = lowerType(pt, param, c)
      bindings.props.set(p.name, { kind: 'prop', name: p.name, type: kind })
      out.props.push({
        name: p.name,
        type: kind,
        ...(kind.kind === 'optional' && { default: { kind: 'nothing' as const, type: kind } }),
        span,
      })
    }
  }
  for (const value of [...out.props, ...out.events.flatMap((e) => e.parameters)]) {
    if (c.models.kept(value.type))
      throw refuse(
        c,
        param,
        'unsupported-props',
        'Declare models passed between components in a shared .ts file',
      )
  }
  if (ts.isIdentifier(param.name)) {
    bindings.propsObject = bindings.symbol(param.name)
    return
  }
  if (!ts.isObjectBindingPattern(param.name))
    throw refuse(
      c,
      param,
      'unsupported-props',
      'Destructure named props or read them from a props parameter',
    )
  for (const e of param.name.elements) {
    if (
      e.dotDotDotToken ||
      e.initializer ||
      !ts.isIdentifier(e.name) ||
      (e.propertyName && !ts.isIdentifier(e.propertyName))
    )
      throw refuse(c, e, 'unsupported-props', 'Destructure each required prop by name')
    const name = (e.propertyName ?? e.name).getText(),
      sym = bindings.symbol(e.name)!
    const prop = bindings.props.get(name),
      event = bindings.callbacks.get(name)
    if (prop) bindings.held.set(sym, prop)
    if (event) bindings.events.set(sym, event)
  }
}

export function lowerComponent(
  name: string,
  source: ts.SourceFile,
  imports: Imported,
  sheets: ReadonlySet<string>,
  bindings: ReactBindings,
  c: Context,
): Draft {
  const fn = componentFunction(source, imports, sheets, c),
    body = fn.body!
  const out: Omit<ir.Component, 'view'> = {
    name,
    props: [],
    events: [],
    state: [],
    computed: [],
    functions: [],
    effects: [],
    watchers: [],
    models: [],
    span: c.span(source),
  }
  const statements = ts.isBlock(body) ? [...body.statements] : []
  const last = statements.at(-1)
  const returned = ts.isBlock(body) ? last && ts.isReturnStatement(last) && last.expression : body
  if (!returned)
    throw refuse(
      c,
      body,
      'unsupported-component',
      'Return the native view as the last statement of the component',
    )
  const defs = ts.isBlock(body) ? statements.slice(0, -1) : []
  const own: PendingModel[] = []
  const param = fn.parameters[0]
  const propsType = param && c.checker.getTypeAtLocation(param)
  for (const s of [...source.statements, ...defs].filter(isTypeDeclaration)) {
    if (propsType && c.checker.getTypeAtLocation(s.name) === propsType) continue
    const model = declareType(s, c)
    if (model) own.push(model)
  }
  const fields = (pending: PendingModel) => {
    pending.model.fields = readFields(pending, c, c.diagnostics)
    out.models.push(pending.model)
  }
  own.forEach(fields)
  declareProps(fn, bindings, c, out)
  const members = new Set([...bindings.props.keys(), ...bindings.callbacks.keys()])
  function memberName(identifier: ts.Identifier) {
    let name = identifier.text
    while (members.has(name)) name += '_'
    members.add(name)
    return name
  }
  const functions: { sig: Signature; fn: FunctionNode; written: ts.Node }[] = []
  const values: {
    name: ts.Identifier
    value: ts.Expression
    held: ir.StateReference | ir.ComputedReference
    deps?: ts.Expression
    ref?: boolean
  }[] = []
  const effects: ts.CallExpression[] = []

  function signature(id: ts.Identifier, f: FunctionNode, written: ts.Node) {
    if (!f.body || f.typeParameters || f.asteriskToken)
      throw refuse(c, f, 'unsupported-function', 'Use a function with a body')
    const isAsync = isAsyncFunction(f)
    const parameters = f.parameters.map((p) => {
      if (!ts.isIdentifier(p.name) || p.dotDotDotToken || p.questionToken || p.initializer)
        throw refuse(c, p, 'unsupported-function', 'A function takes named required parameters')
      return { name: p.name.text, type: lowerType(c.checker.getTypeAtLocation(p), p, c) }
    })
    const ret = c.checker.getSignatureFromDeclaration(f)!.getReturnType()
    const sig = {
      name: memberName(id),
      parameters,
      result: isAsync
        ? awaitedResult(f, id, c)
        : ret.flags & ts.TypeFlags.Void
          ? undefined
          : lowerType(ret, id, c),
      ...(isAsync && { async: true as const }),
    }
    functions.push({ sig, fn: f, written })
    bindings.functions.set(bindings.symbol(id)!, sig)
  }
  for (const s of defs) {
    if (isTypeDeclaration(s)) continue
    if (ts.isFunctionDeclaration(s) && s.name) {
      signature(s.name, s, s)
      continue
    }
    if (ts.isExpressionStatement(s) && ts.isCallExpression(s.expression)) {
      const hook = imported(s.expression.expression, c.checker)
      if (hook?.from === 'react' && hook.name === 'useEffect') {
        effects.push(s.expression)
        continue
      }
    }
    if (!(ts.isVariableStatement(s) && s.declarationList.flags & ts.NodeFlags.Const))
      throw refuse(
        c,
        s,
        'unsupported-hook',
        'Declare hooks and derived values unconditionally before returning JSX',
      )
    for (const d of s.declarationList.declarations) {
      const init = d.initializer
      if (!init)
        throw refuse(c, d, 'unsupported-declaration', 'A declaration needs an initial value')
      const reading = ts.isCallExpression(init) ? provided(init, c) : undefined
      if (reading === null) {
        throw refuse(
          c,
          init,
          'refused-context',
          `${init.getText()} cannot be read: its provider is refused`,
        )
      }
      if (reading) {
        readContext(d.name, reading, bindings, c)
        continue
      }
      const call = ts.isCallExpression(init) ? init : undefined
      const from = call && imported(call.expression, c.checker)
      const hook = from?.from === 'react' ? from.name : undefined
      if (hook?.startsWith('use') && !['useState', 'useMemo', 'useRef'].includes(hook))
        throw refuse(c, init, 'unsupported-hook', `${hook} is not supported in this declaration`)
      if (ts.isIdentifier(d.name) && isFunction(init)) {
        signature(d.name, init, d)
        continue
      }
      const state = hook === 'useState',
        ref = hook === 'useRef'
      let id: ts.Identifier
      let setter: ts.Identifier | undefined
      if (state && ts.isArrayBindingPattern(d.name)) {
        const [first, second] = d.name.elements
        const plain = (e: ts.ArrayBindingElement | undefined) =>
          e &&
          ts.isBindingElement(e) &&
          !e.initializer &&
          !e.dotDotDotToken &&
          ts.isIdentifier(e.name)
            ? e.name
            : undefined
        const a = plain(first)
        setter = plain(second)
        if (!a || (second && !setter) || d.name.elements.length > 2)
          throw refuse(c, d, 'unsupported-state', 'Destructure useState as [value, setValue]')
        id = a
      } else if (!state && ts.isIdentifier(d.name)) id = d.name
      else throw refuse(c, d, 'unsupported-state', 'Destructure useState as [value, setValue]')
      let value: ts.Expression = init
      let deps: ts.Expression | undefined
      if (state || ref || hook === 'useMemo') {
        const arg = call!.arguments[0]
        if (!arg || call!.arguments.length !== (hook === 'useMemo' ? 2 : 1))
          throw refuse(
            c,
            init,
            'unsupported-hook',
            'Give the hook its initial value or its calculation and dependencies',
          )
        if (hook === 'useMemo' || (state && isFunction(arg))) {
          const result = getterResult(arg)
          if (!result || !isFunction(arg) || arg.parameters.length)
            throw refuse(
              c,
              arg,
              'unsupported-hook',
              'A calculation returns one expression and takes no parameters',
            )
          value = result
        } else value = arg
        deps = call!.arguments[1]
      }
      let type = c.checker.getTypeAtLocation(id)
      if (ref) {
        const current = type.getProperty('current')
        if (current) type = c.checker.getTypeOfSymbolAtLocation(current, id)
      }
      if ((state || ref) && ts.isObjectLiteralExpression(value) && !supportedType(type, c)) {
        fields(declareModel(id.text[0]!.toUpperCase() + id.text.slice(1), value, type, value, c))
      }
      const held = {
        kind: state || ref ? ('state' as const) : ('computed' as const),
        name: memberName(id),
        type: lowerType(type, id, c),
      }
      if (ref && held.kind === 'state')
        bindings.refs.set(bindings.symbol(id)!, { ...held, kind: 'state' })
      else bindings.held.set(bindings.symbol(id)!, held)
      if (setter) bindings.setters.set(bindings.symbol(setter)!, { ...held, kind: 'state' })
      values.push({ name: id, value, held, deps, ref })
    }
  }
  for (const entry of values) {
    const { held } = entry
    const { value, storageKey, secure } =
      held.kind === 'state' && !entry.ref
        ? storedInitial(entry.value, c)
        : { value: entry.value, storageKey: undefined, secure: undefined }
    let lowered = lowerExpression(value, c, held.type)
    if (held.kind === 'state') {
      if (entry.ref && lowered.kind === 'state') {
        if (lowered.type.kind === 'object' || lowered.type.kind === 'array')
          throw refuse(
            c,
            value,
            'unsupported-initializer',
            'Initialize the ref with its own value. A model or array shared at initialization needs a common native reference.',
          )
        const read = lowered.name
        lowered = out.state.find((s) => s.name === read)?.initial ?? lowered
      }
      ir.visitExpression(lowered, c.span(value), {
        expression(e) {
          if (['state', 'prop', 'computed', 'invoke'].includes(e.kind))
            throw refuse(
              c,
              value,
              'unsupported-initializer',
              'Initial state needs a constant value',
            )
        },
      })
      out.state.push({
        ...(storageKey && { storageKey }),
        ...(secure && { secure }),
        name: held.name,
        type: held.type,
        initial: conform(lowered, held.type, value, c),
        span: c.span(entry.name),
      })
    } else {
      out.computed.push({
        name: held.name,
        type: held.type,
        value: conform(lowered, held.type, value, c),
        span: c.span(entry.name),
      })
      if (entry.deps) out.computed.at(-1)!.dependencies = dependencies(entry.deps, c, bindings)
    }
  }
  for (const { fn: f, sig, written } of functions) {
    f.parameters.forEach((p, i) =>
      declareLocal(c, p.name as ts.Identifier, sig.parameters[i]!.type),
    )
    out.functions.push({
      ...sig,
      body: lowerBody(f.body!, { ...c, result: sig.result, async: sig.async }),
      span: c.span(written),
    })
  }
  for (const call of effects) {
    const [run, deps] = call.arguments
    if (!run || !deps || call.arguments.length !== 2)
      throw refuse(
        c,
        call,
        'unsupported-watch',
        'useEffect needs an explicit dependency array for native rendering',
      )
    const effectType = c.checker.getTypeAtLocation(run).getCallSignatures()[0]?.getReturnType()
    if (effectType && !(effectType.flags & ts.TypeFlags.Void)) {
      throw refuse(
        c,
        run,
        'unsupported-effect-cleanup',
        'A native effect can update state or a ref. Effect cleanup functions are not supported.',
      )
    }
    const reads = dependencies(deps, c, bindings)
    const handler = bindings.function(run) ?? namedFunction(run, c)
    let action: ir.Statement[]
    if (handler && !handler.parameters.length && !handler.result)
      action = [
        {
          kind: 'call',
          function: handler.name,
          ...('shared' in handler && handler.shared === true ? { shared: true as const } : {}),
          arguments: [],
          span: c.span(run),
        },
      ]
    else if (
      isFunction(run) &&
      run.body &&
      !run.parameters.length &&
      !has(run, ts.SyntaxKind.AsyncKeyword) &&
      !run.asteriskToken
    )
      action = lowerBody(run.body, c)
    else
      throw refuse(
        c,
        run,
        'unsupported-watch',
        'An effect takes a synchronous callback without parameters or cleanup',
      )
    if (!reads.length) reads.push({ kind: 'literal', type: { kind: 'boolean' }, value: true })
    out.watchers.push({
      sameValue: true,
      immediate: true,
      sources: reads.map((source) => ({ source, value: undefined, previous: undefined })),
      body: action,
      span: c.span(call),
    })
  }
  const root = render(returned, imports, bindings, c)
  return { declared: out, root }
}

function dependencies(node: ts.Expression, c: Context, bindings: ReactBindings): ir.Expression[] {
  if (!ts.isArrayLiteralExpression(node))
    throw refuse(c, node, 'unsupported-dependencies', 'Write dependencies as an inline array')
  return node.elements.flatMap((element) =>
    bindings.lookup(bindings.setters, element) ? [] : [lowerExpression(element, c)],
  )
}

/** `const { items, add } = useCart()`, or `const cart = useCart()` read as `cart.items`. */
function readContext(
  name: ts.BindingName,
  members: Provided,
  bindings: ReactBindings,
  c: Context,
): void {
  if (ts.isIdentifier(name)) {
    const symbol = bindings.symbol(name)
    if (symbol) bindings.provided.set(symbol, members)
    return
  }
  if (!ts.isObjectBindingPattern(name)) {
    throw refuse(
      c,
      name,
      'unsupported-context',
      'Name what a context gives, or take it apart by name',
    )
  }
  for (const element of name.elements) {
    const written = element.propertyName ?? element.name
    if (
      element.dotDotDotToken ||
      element.initializer ||
      !ts.isIdentifier(element.name) ||
      !ts.isIdentifier(written)
    ) {
      throw refuse(c, element, 'unsupported-context', 'Take what a context gives apart by name')
    }
    const member = members.get(written.text)
    if (!member) {
      throw refuse(c, element, 'unsupported-context', `The context gives no ${written.text}`)
    }
    const symbol = bindings.symbol(element.name)
    if (!symbol) continue
    if (member.kind === 'held') bindings.held.set(symbol, member.held)
    else if (member.kind === 'setter') bindings.setters.set(symbol, member.held)
    else bindings.functions.set(symbol, member.signature)
  }
}
