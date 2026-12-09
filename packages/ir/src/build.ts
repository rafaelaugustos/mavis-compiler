import type { Expression, Literal } from './expression.js'

export function text(value: string): Literal {
  return { kind: 'literal', value, type: { kind: 'string' } }
}

function isText(expression: Expression): expression is Literal & { value: string } {
  return expression.kind === 'literal' && typeof expression.value === 'string'
}

export function interpolate(parts: Expression[]): Expression {
  const merged: Expression[] = []
  for (const part of parts.flatMap((part) =>
    part.kind === 'interpolation' ? part.parts : [part],
  )) {
    const previous = merged.at(-1)
    if (isText(part) && previous && isText(previous)) {
      merged[merged.length - 1] = text(previous.value + part.value)
    } else if (!isText(part) || part.value !== '') {
      merged.push(part)
    }
  }
  const [only] = merged
  if (!only) return text('')
  if (merged.length === 1 && only.type.kind === 'string') return only
  return { kind: 'interpolation', parts: merged, type: { kind: 'string' } }
}
