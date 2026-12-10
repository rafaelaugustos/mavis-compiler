import type { Diagnostic, Span } from '@rafaelaugusto/mavis-compiler-ir'
import ts from 'typescript'
import type { Range } from './origin.js'

export interface VirtualFile {
  path: string
  text: string
}

export interface Project {
  program: ts.Program
  checker: ts.TypeChecker
}

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2023,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  types: [],
}

export function createProject(files: VirtualFile[], extra: ts.CompilerOptions = {}): Project {
  const compilerOptions = { ...options, ...extra }
  const virtual = new Map(files.map((file) => [file.path, file.text]))
  const host = ts.createCompilerHost(compilerOptions, true)
  const fileExists = host.fileExists.bind(host)
  const readFile = host.readFile.bind(host)
  host.fileExists = (path) => virtual.has(path) || fileExists(path)
  host.readFile = (path) => virtual.get(path) ?? readFile(path)
  const program = ts.createProgram({
    rootNames: [...virtual.keys()],
    options: compilerOptions,
    host,
  })
  return { program, checker: program.getTypeChecker() }
}

/** Whether a module can be imported from a file, as the project would resolve it. */
export function isInstalled(module: string, from: string): boolean {
  return ts.resolveModuleName(module, from, options, ts.sys).resolvedModule !== undefined
}

/** An error in text that a generated module holds more than once is reported once. */
export function typeErrors(
  project: Project,
  file: ts.SourceFile,
  span: (range: Range) => Span,
): Diagnostic[] {
  const found = new Map<string, Diagnostic>()
  for (const diagnostic of [
    ...project.program.getSyntacticDiagnostics(file),
    ...project.program.getSemanticDiagnostics(file),
  ]) {
    const start = diagnostic.start ?? 0
    const at = span({ start, end: start + (diagnostic.length ?? 0) })
    const message = `TS${diagnostic.code}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`
    found.set(`${at.start.line}:${at.start.column} ${message}`, {
      code: 'typescript',
      message,
      span: at,
    })
  }
  return [...found.values()]
}
