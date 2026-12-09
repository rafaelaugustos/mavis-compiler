import type * as ir from '@rafaelaugusto/typewing-ir'
import type { AuthoredFile } from '@rafaelaugusto/typewing-typescript'
import postcss, { CssSyntaxError, type ChildNode, type Declaration } from 'postcss'
import { PROPERTIES, type Declared } from './declared.js'

/** A `<style>` block, with where its text starts in the file. */
export interface StyleBlock {
  text: string
  offset: number
}

/** The rules of a component, in the order they were written. */
export interface Sheet {
  rules: Rule[]
}

export interface Rule {
  /** A class has a dot before its name and an element has none. */
  selector: string
  declared: Declared
}

const SELECTOR = /^\.?[A-Za-z_][\w-]*$/

export const CODE = 'unsupported-style'

export function readSheet(
  blocks: StyleBlock[],
  file: AuthoredFile,
  diagnostics: ir.Diagnostic[],
): Sheet {
  const rules: Rule[] = []
  for (const block of blocks) {
    const refuse = (message: string, start: number, end = start) => {
      diagnostics.push({
        code: CODE,
        message,
        span: file.span(block.offset + start, block.offset + end),
      })
    }
    const starts = (node: ChildNode) => node.source?.start?.offset ?? 0
    const ends = (node: ChildNode) => node.source?.end?.offset ?? starts(node)

    const declare = (node: Declaration): Declared => {
      const property = PROPERTIES.find(({ css }) => css === node.prop.toLowerCase())
      if (!property) {
        refuse(`${node.prop} is not supported yet`, starts(node), ends(node))
        return {}
      }
      if (node.important) {
        refuse('!important is not supported yet', starts(node), ends(node))
        return {}
      }
      const declared = property.read(node.value.trim())
      if (!declared) refuse(`${property.css} takes ${property.takes}`, starts(node), ends(node))
      return declared ?? {}
    }

    for (const node of parse(block.text, refuse)) {
      if (node.type === 'comment') continue
      if (node.type !== 'rule') {
        const name = node.type === 'atrule' ? `@${node.name}` : 'This'
        refuse(`${name} is not supported in a stylesheet yet`, starts(node), ends(node))
        continue
      }
      const at = (selector: string) => starts(node) + node.selector.indexOf(selector)
      let declared: Declared = {}
      for (const child of node.nodes) {
        if (child.type === 'decl') {
          declared = { ...declared, ...declare(child) }
        } else if (child.type !== 'comment') {
          refuse('A rule inside a rule is not supported yet', starts(child), ends(child))
        }
      }
      for (const selector of node.selectors) {
        if (SELECTOR.test(selector)) {
          rules.push({ selector, declared })
        } else {
          refuse(
            `${selector} is not supported: a selector is a class or an element for now`,
            at(selector),
            at(selector) + selector.length,
          )
        }
      }
    }
  }
  return { rules }
}

function parse(text: string, refuse: (message: string, start: number) => void): ChildNode[] {
  try {
    return postcss.parse(text).nodes
  } catch (error) {
    if (!(error instanceof CssSyntaxError)) throw error
    const lines = text.split('\n').slice(0, (error.line ?? 1) - 1)
    const before = lines.reduce((length, line) => length + line.length + 1, 0)
    refuse(error.reason, before + (error.column ?? 1) - 1)
    return []
  }
}
