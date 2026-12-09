import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = fileURLToPath(new URL('../../fixtures/', import.meta.url))

export interface Fixture {
  name: string
  root: string
  ir: string
  /** The files of a frontend's directory that are components, which is what a frontend is given. */
  sources(frontend: string, extension: string): string[]
  expected(backend: string): string
}

export const fixtures: Fixture[] = readdirSync(directory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => {
    const root = join(directory, name)
    return {
      name,
      root,
      ir: join(root, 'ir.json'),
      sources: (frontend, extension) =>
        readdirSync(join(root, frontend))
          .filter((file) => file.endsWith(extension))
          .sort()
          .map((file) => join(root, frontend, file)),
      expected: (backend) => join(root, backend),
    }
  })
