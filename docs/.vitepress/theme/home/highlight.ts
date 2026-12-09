export type Syntax = 'vue' | 'react' | 'dart' | 'swift' | 'kotlin'

export interface Token {
  text: string
  kind: 'plain' | 'keyword' | 'string' | 'name' | 'type' | 'number' | 'punctuation'
}

const SWIFT =
  /("(?:[^"\\]|\\.)*")|(\b(?:if|else|let|var|func|private|struct|return|in|some|import)\b)|(\b\d+(?:\.\d+)?\b)|(\.[a-z]\w*)|(\b[A-Z]\w*)|([{}()[\]:,$\\`]+)/g
const VUE =
  /("(?:[^"\\]|\\.)*"|'[^']*'|`[^`]*`)|(\b(?:const|let|function|return|import|from)\b|<\/?|\/?>)|(\b\d+(?:\.\d+)?\b)|([:@]?[a-zA-Z][\w.-]*(?==))|(\b[A-Z]\w*)|([{}()[\]=,]+)/g

const DART =
  /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b(?:for|final|in|if|else|return|get|const|double|int)\b)|(\b\d+(?:\.\d+)?\b)|(\b[a-z]\w*(?=:|\())|(\b[A-Z]\w*)|([{}()[\]:,]+)/g
const KOTLIN =
  /("(?:[^"\\]|\\.)*")|(\b(?:val|var|fun|if|else|private|get|return|in)\b)|(\b\d+(?:\.\d+)?\b)|(\.[a-z]\w*)|(\b[A-Z]\w*)|([{}()[\]:,]+)/g
const syntax = { swift: SWIFT, vue: VUE, react: VUE, dart: DART, kotlin: KOTLIN }

const KINDS: Token['kind'][] = ['string', 'keyword', 'number', 'name', 'type', 'punctuation']

/** Colors a line of the excerpts well enough to read it. It is no parser of the languages. */
export function tokens(line: string, language: Syntax): Token[] {
  const found: Token[] = []
  let from = 0
  for (const match of line.matchAll(syntax[language])) {
    if (match.index > from) found.push({ text: line.slice(from, match.index), kind: 'plain' })
    const group = match.slice(1).findIndex((text) => text !== undefined)
    found.push({ text: match[0], kind: KINDS[group]! })
    from = match.index + match[0].length
  }
  if (from < line.length) found.push({ text: line.slice(from), kind: 'plain' })
  return found
}
