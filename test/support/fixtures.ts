import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = fileURLToPath(new URL('../../fixtures/', import.meta.url))

export interface Fixture {
  name: string
  root: string
  ir: string
  sources(frontend: string): string[]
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
      sources: (frontend) =>
        readdirSync(join(root, frontend))
          .sort()
          .map((file) => join(root, frontend, file)),
      expected: (backend) => join(root, backend),
    }
  })
