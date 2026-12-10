import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import ts from 'typescript'
import { declareLocal, refuse, type Context } from './context.js'
import { lowerExpression } from './expression.js'
import { lowerBody } from './statement.js'
import { lowerType } from './type.js'

export const HTTP_MODULE = '@rafaelaugusto/mavis-compiler/http'

export function lowerRequest(call: ts.CallExpression, c: Context): ir.HttpCall | undefined {
  const member = ts.isPropertyAccessExpression(call.expression) ? call.expression : undefined
  const imported = c.checker.getSymbolAtLocation(member?.expression ?? call.expression)
    ?.declarations?.[0]
  const source =
    imported &&
    ts.isImportSpecifier(imported) &&
    !member &&
    (imported.propertyName ?? imported.name).text === 'request'
      ? imported.parent.parent.parent.moduleSpecifier
      : imported && ts.isNamespaceImport(imported) && member?.name.text === 'request'
        ? imported.parent.parent.moduleSpecifier
        : undefined
  if (!source || !ts.isStringLiteral(source) || source.text !== HTTP_MODULE) return
  const fail = (node: ts.Node, message: string): never => {
    throw refuse(c, node, 'invalid-request', message)
  }
  const [url, options] = call.arguments
  if (!url || !options || !ts.isObjectLiteralExpression(options))
    return fail(call, 'Write request(url, { ... }) with named options')
  const values = new Map<string, ts.Expression>()
  for (const p of options.properties) {
    if (
      (!ts.isPropertyAssignment(p) && !ts.isShorthandPropertyAssignment(p)) ||
      !ts.isIdentifier(p.name)
    )
      return fail(p, 'Write each request option by name')
    values.set(p.name.text, ts.isShorthandPropertyAssignment(p) ? p.name : p.initializer)
  }
  const method = values.get('method')
  const verb = !method ? 'GET' : ts.isStringLiteral(method) ? method.text : ''
  if (verb !== 'GET' && verb !== 'PATCH' && verb !== 'POST' && verb !== 'DELETE')
    return fail(method ?? call, 'Write GET, POST, PATCH or DELETE as a literal method')
  if (
    values.has('body') !== (verb === 'POST' || verb === 'PATCH') ||
    (verb !== 'GET' && values.has('query')) ||
    (verb === 'GET' && !values.has('onData'))
  )
    return fail(call, 'GET needs onData, only GET takes query, and POST and PATCH need body')
  const declared = call.typeArguments?.[0]
  const responseType = (parameter: ir.Type) => {
    if (!declared) return parameter
    const type = lowerType(c.checker.getTypeFromTypeNode(declared), declared, c)
    if (!ir.sameType(type, parameter))
      return fail(declared, 'onData must accept the declared response model')
    return type
  }
  const handlers: ir.Handler[] = []
  let result: ir.Type | undefined
  const events = new Map([
    ['onData', 'data'],
    ['onStart', 'start'],
    ['onSuccess', 'success'],
    ['onError', 'error'],
    ['onFieldError', 'fieldError'],
  ])
  for (const [key, value] of values) {
    if (['method', 'body', 'query'].includes(key)) continue
    const event = events.get(key)
    if (!event) return fail(value, 'Unknown request option ' + key)
    const setter = c.bindings.setter?.(value)
    if (setter && (event === 'data' || (event === 'error' && setter.type.kind === 'string'))) {
      const parameter = '__mvArgument0'
      const type = setter.type
      if (event === 'data') result = responseType(type)
      handlers.push({
        event,
        parameters: [parameter],
        body: [
          {
            kind: 'assign',
            operator: '=',
            target: { ...setter },
            value: { kind: 'local', name: parameter, type },
            span: c.span(value),
          },
        ],
      })
      continue
    }
    const signature = c.checker.getSignaturesOfType(
      c.checker.getTypeAtLocation(value),
      ts.SignatureKind.Call,
    )[0]
    const params = signature?.parameters ?? []
    const types = params.map((p) =>
      lowerType(c.checker.getTypeOfSymbolAtLocation(p, value), value, c),
    )
    const arity = event === 'data' || event === 'error' ? 1 : event === 'fieldError' ? 2 : 0
    if (params.length > arity || (event === 'data' && params.length !== 1))
      return fail(
        value,
        'onData takes one typed response; other callbacks may omit unused arguments',
      )
    if (event === 'data') result = responseType(types[0]!)
    if (ts.isArrowFunction(value) || ts.isFunctionExpression(value)) {
      if (
        value.asteriskToken ||
        value.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword)
      )
        return fail(value, 'Use a synchronous native request callback')
      const inside = {
        ...c,
        result: undefined,
        locals: new Map(c.locals),
        variables: new Map(c.variables),
      }
      const parameters = value.parameters.map((p, i) => {
        if (!ts.isIdentifier(p.name) || p.initializer || p.dotDotDotToken)
          return fail(p, 'Name each callback parameter')
        return declareLocal(inside, p.name, types[i]!).name
      })
      handlers.push({ event, parameters, body: lowerBody(value.body, inside) })
    } else {
      const fn = c.bindings.function(value)
      if (!fn) return fail(value, 'Use a component function or an inline callback')
      const args = types.map((type, i) => ({
        kind: 'local' as const,
        type,
        name: '__mvArgument' + i,
      }))
      handlers.push({
        event,
        parameters: args.map((p) => p.name),
        body: [{ kind: 'call', function: fn.name, arguments: args, span: c.span(value) }],
      })
    }
  }
  const query = values.get('query'),
    body = values.get('body')
  return {
    kind: 'http',
    method: verb,
    url: lowerExpression(url, c),
    ...(query && { query: lowerExpression(query, c) }),
    ...(body && { body: lowerExpression(body, c) }),
    ...(result && { result }),
    handlers,
    span: c.span(call),
  }
}
