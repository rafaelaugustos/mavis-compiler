import type * as ir from '@typewing/ir'
import type { AuthoredFile, Range } from '@typewing/typescript'
import {
  NodeTypes,
  type DirectiveNode,
  type ElementNode,
  type RootNode,
  type SourceLocation,
  type TemplateChildNode,
} from '@vue/compiler-dom'

export interface TemplateElement {
  tag: string
  props: TemplateProp[]
  children: TemplateElement[]
  span: ir.Span
}

export type TemplateProp = StaticProp | WrittenProp

export interface StaticProp {
  kind: 'static'
  name: string
  value: string
  span: ir.Span
}

/** `:name="…"` or `@name="…"`, with where its expression is written in the file. */
export interface WrittenProp {
  kind: 'bound' | 'event'
  name: string
  written: Range
  span: ir.Span
}

/** The template's structure, read before any of its expressions is typed. */
export function readTemplate(
  root: RootNode,
  file: AuthoredFile,
  diagnostics: ir.Diagnostic[],
): TemplateElement | undefined {
  const span = (loc: SourceLocation) => file.span(loc.start.offset, loc.end.offset)

  const written = (directive: DirectiveNode): WrittenProp | undefined => {
    const { name, arg, exp } = directive
    const kind = name === 'bind' ? 'bound' : name === 'on' ? 'event' : undefined
    const isPlain = arg?.type === NodeTypes.SIMPLE_EXPRESSION && arg.isStatic
    if (kind && isPlain && exp && directive.modifiers.length === 0) {
      const { start, end } = exp.loc
      return {
        kind,
        name: arg.content,
        written: { start: start.offset, end: end.offset },
        span: span(directive.loc),
      }
    }
    diagnostics.push({
      code: 'unsupported-directive',
      message: `${directive.rawName ?? `v-${name}`} is not supported yet`,
      span: span(directive.loc),
    })
    return undefined
  }

  const element = (node: ElementNode): TemplateElement => ({
    tag: node.tag,
    props: node.props.flatMap((prop): TemplateProp[] => {
      if (prop.type === NodeTypes.ATTRIBUTE) {
        const value = prop.value?.content ?? ''
        return [{ kind: 'static', name: prop.name, value, span: span(prop.loc) }]
      }
      const directive = written(prop)
      return directive ? [directive] : []
    }),
    children: children(node.children),
    span: span(node.loc),
  })

  const children = (nodes: TemplateChildNode[]): TemplateElement[] =>
    nodes.flatMap((node, index) => {
      if (node.type === NodeTypes.COMMENT) return []
      if (node.type === NodeTypes.ELEMENT) return [element(node)]
      if (!isText(nodes[index - 1])) {
        diagnostics.push({
          code: 'unsupported-text',
          message: 'Text between tags is not supported yet',
          span: span(node.loc),
        })
      }
      return []
    })

  const roots = children(root.children)
  const [only] = roots
  if (only && roots.length === 1) return only
  diagnostics.push({
    code: 'unsupported-template',
    message: 'A template needs exactly one root element for now',
    span: roots[1]?.span ?? file.span(0, 0),
  })
  return undefined
}

function isText(node: TemplateChildNode | undefined): boolean {
  return node?.type === NodeTypes.TEXT || node?.type === NodeTypes.INTERPOLATION
}

export function* writtenProps(element: TemplateElement): Generator<WrittenProp> {
  for (const prop of element.props) {
    if (prop.kind !== 'static') yield prop
  }
  for (const child of element.children) yield* writtenProps(child)
}
