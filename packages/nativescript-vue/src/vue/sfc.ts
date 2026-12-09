import { Refusal, type AuthoredFile, type Range } from '@typewing/typescript'
import type { RootNode } from '@vue/compiler-dom'
import { parse } from '@vue/compiler-sfc'

export interface Sfc {
  script: Range | undefined
  template: RootNode
}

export function readSfc(file: AuthoredFile): Sfc {
  const refuse = (code: string, message: string, at: Range = { start: 0, end: 0 }) =>
    new Refusal({ code, message, span: file.span(at.start, at.end) })
  const range = (loc: { start: { offset: number }; end: { offset: number } }): Range => ({
    start: loc.start.offset,
    end: loc.end.offset,
  })

  const { descriptor, errors } = parse(file.text, { filename: file.path, sourceMap: false })
  const [error] = errors
  if (error) {
    throw refuse(
      'invalid-sfc',
      error.message,
      'loc' in error && error.loc ? range(error.loc) : undefined,
    )
  }
  const { scriptSetup, script, template, styles } = descriptor
  const unsupported = script ?? styles[0]
  if (unsupported) {
    throw refuse(
      'unsupported-block',
      `<${unsupported.type}> blocks are not supported yet`,
      range(unsupported.loc),
    )
  }
  if (scriptSetup && scriptSetup.lang !== 'ts') {
    throw refuse(
      'unsupported-script',
      'The script has to be <script setup lang="ts">',
      range(scriptSetup.loc),
    )
  }
  if (!template?.ast) {
    throw refuse('missing-template', 'A component needs a <template> block written in HTML')
  }
  return { script: scriptSetup ? range(scriptSetup.loc) : undefined, template: template.ast }
}
