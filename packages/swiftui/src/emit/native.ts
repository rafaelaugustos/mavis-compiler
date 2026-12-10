import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import { handlerName, identifier, typeName } from '../swift.js'

const callback = ({ parameters }: ir.Event) =>
  `((${parameters.map(({ type }) => typeName(type)).join(', ')}) -> Void)?`

/** What a native looks like in Swift, as its declaration has it written by hand. */
export function swiftSignature(native: ir.Native): string {
  if (native.kind === 'function') {
    const parameters = native.parameters.map(
      ({ name, type }) => `${identifier(name)}: ${typeName(type)}`,
    )
    const result = native.result ? ` -> ${typeName(native.result)}` : ''
    return `func ${identifier(native.name)}(${parameters.join(', ')})${result}`
  }
  const members = [
    ...native.props.map(({ name, type, optional, span }) => ({
      span,
      text: `${optional ? 'var' : 'let'} ${identifier(name)}: ${typeName(type)}${optional ? ' = …' : ''}`,
    })),
    ...native.events.map((event) => ({
      span: event.span,
      text: `var ${handlerName(event.name)}: ${callback(event)} = nil`,
    })),
  ].sort(ir.byPosition)
  return `struct ${identifier(native.name)}: View { ${members.map(({ text }) => text).join('; ')} }`
}

function declares(contents: string, native: ir.Native): boolean {
  const name = native.name.replace(/[^A-Za-z0-9_]/g, '')
  const declaration =
    native.kind === 'view' ? `\\bstruct\\s+${name}\\b` : `\\bfunc\\s+${name}\\s*\\(`
  return new RegExp(declaration).test(contents)
}

/**
 * The Swift files written beside the declarations of the natives, in a folder of their own. Each
 * declaration has one, which declares every native that it declares.
 */
export function nativeFiles(
  natives: readonly ir.Native[],
  sources: ReadonlyMap<string, ir.NativeSources> | undefined,
  diagnostics: ir.Diagnostic[],
): ir.OutputFile[] {
  const byFile = ir.nativesByFile(natives)
  const written = new Map<string, string>()
  const files: ir.OutputFile[] = []
  for (const [file, declared] of byFile) {
    const source = sources?.get(file)?.swift
    const [first] = declared
    if (!source) {
      diagnostics.push({
        code: 'missing-native',
        message: `${file.replace(/\.tsx?$/, '.swift')} was not found: it writes ${declared.map(({ name }) => name).join(', ')} in Swift`,
        span: first!.span,
      })
      continue
    }
    for (const native of declared) {
      if (declares(source.contents, native)) continue
      diagnostics.push({
        code: 'missing-native',
        message: `${source.path} has no ${native.name}: write ${swiftSignature(native)}`,
        span: native.span,
      })
    }
    const path = `Native/${source.path.slice(source.path.lastIndexOf('/') + 1)}`
    const other = written.get(path)
    if (other) {
      diagnostics.push({
        code: 'duplicate-native',
        message: `${other} is already written to ${path}: name one of them otherwise`,
        span: first!.span,
      })
      continue
    }
    written.set(path, source.path)
    files.push({ path, contents: source.contents })
  }
  return files
}
