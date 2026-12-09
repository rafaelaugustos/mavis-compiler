import type * as ir from '@typewing/ir'
import {
  createProject,
  Models,
  typeErrors,
  type AuthoredFile,
  type Context,
  type Range,
} from '@typewing/typescript'
import type { Node } from '../element.js'
import { ComponentBindings } from './bindings.js'
import { lowerScript, type Script } from './script.js'
import { TemplateScope } from './scope.js'
import { readSfc } from './sfc.js'
import { readTemplate } from './template-tree.js'
import { lowerTemplate } from './template.js'
import { buildVirtualModule } from './virtual.js'

export interface VueComponent extends Script {
  root: Node
}

export function lowerSfc(
  file: AuthoredFile,
  path: string,
  diagnostics: ir.Diagnostic[],
): VueComponent | undefined {
  const sfc = readSfc(file)
  const template = readTemplate(sfc.template, file, diagnostics)
  if (!template || diagnostics.length > 0) return undefined

  const module = buildVirtualModule(file, sfc.script, template)
  const virtualPath = `${path}.ts`
  const project = createProject([{ path: virtualPath, text: module.text }])
  const source = project.program.getSourceFile(virtualPath)
  if (!source) throw new Error(`${virtualPath} is not in the program`)

  const nowhere = file.span(0, 0)
  const locate = (range: Range) => module.origin.locate(range) ?? nowhere
  const errors = typeErrors(project, source, locate)
  if (errors.length > 0) {
    const written = errors.filter((error) => error.span !== nowhere)
    diagnostics.push(...(written.length > 0 ? written : errors))
    return undefined
  }

  const scope = new TemplateScope(source, project.checker)
  const bindings = new ComponentBindings(project.checker, scope.names)
  const context: Context = {
    checker: project.checker,
    bindings,
    models: new Models(project.checker),
    locals: new Map(),
    variables: new Map(),
    diagnostics,
    span: (node) => locate({ start: node.getStart(), end: node.getEnd() }),
  }
  const script = lowerScript(
    source.statements.filter((statement) => statement.getStart() < module.scriptEnd),
    bindings,
    context,
  )
  const root = lowerTemplate(template, module, scope, context)
  return root && { ...script, root }
}
