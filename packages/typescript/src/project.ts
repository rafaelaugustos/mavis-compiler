import type { Diagnostic, Span } from '@typewing/ir'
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
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  types: [],
}

export function createProject(files: VirtualFile[]): Project {
  const virtual = new Map(files.map((file) => [file.path, file.text]))
  const host = ts.createCompilerHost(options, true)
  const fileExists = host.fileExists.bind(host)
  const readFile = host.readFile.bind(host)
  host.fileExists = (path) => virtual.has(path) || fileExists(path)
  host.readFile = (path) => virtual.get(path) ?? readFile(path)
  const program = ts.createProgram({ rootNames: [...virtual.keys()], options, host })
  return { program, checker: program.getTypeChecker() }
}

export function typeErrors(
  project: Project,
  file: ts.SourceFile,
  span: (range: Range) => Span,
): Diagnostic[] {
  const found = [
    ...project.program.getSyntacticDiagnostics(file),
    ...project.program.getSemanticDiagnostics(file),
  ]
  return found.map((diagnostic) => {
    const start = diagnostic.start ?? 0
    return {
      code: 'typescript',
      message: `TS${diagnostic.code}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`,
      span: span({ start, end: start + (diagnostic.length ?? 0) }),
    }
  })
}
