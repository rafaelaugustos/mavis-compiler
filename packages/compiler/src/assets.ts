import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import {
  visitViews,
  type Module,
  type Picture,
  type OutputFile,
  type Diagnostic,
} from '@rafaelaugusto/typewing-ir'

/** Resolve assets from the declaring file, even when two child components use the same basename. */
export function imageAssets(module: Module, root: string) {
  const assets = new Map<Picture | { path: string }, OutputFile>()
  const files = new Map<string, OutputFile>()
  const diagnostics: Diagnostic[] = []
  for (const component of module.components)
    visitViews([component.view], {
      view(node) {
        if (node.kind !== 'picture' || node.source.kind === 'uri') return
        const paths = node.source.kind === 'asset' ? [node.source] : node.source.choices
        for (const choice of paths) {
          const file = resolve(root, dirname(node.span.file), choice.path)
          try {
            let asset = files.get(file)
            if (!asset) {
              const bytes = readFileSync(file)
              const png = bytes
                .subarray(0, 8)
                .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
              const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
              if (!png && !jpeg) throw new Error('expected a PNG or JPEG image')
              const hash = createHash('sha256').update(bytes).digest('hex')
              asset = {
                path: `tw_${hash}.${png ? 'png' : 'jpg'}`,
                contents: bytes.toString('base64'),
                encoding: 'base64',
              }
              files.set(file, asset)
            }
            assets.set(node.source.kind === 'asset' ? node : choice, asset)
          } catch (error) {
            diagnostics.push({
              code: 'invalid-image',
              span: node.span,
              message: `Cannot package ${choice.path}: ${error instanceof Error ? error.message : String(error)}`,
            })
          }
        }
      },
    })
  return { assets, diagnostics }
}
