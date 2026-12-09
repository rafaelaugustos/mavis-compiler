const INDENT = '    '

export class Writer {
  private readonly lines: string[] = []
  private depth = 0

  line(text = ''): void {
    for (const line of text.split('\n')) {
      this.lines.push(line === '' ? '' : INDENT.repeat(this.depth) + line)
    }
  }

  indent(body: () => void): void {
    this.depth++
    body()
    this.depth--
  }

  block(open: string, body: () => void): void {
    this.line(open)
    this.indent(body)
    this.line('}')
  }

  toString(): string {
    return this.lines.join('\n') + '\n'
  }
}
