import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const packages = fileURLToPath(new URL('./packages/', import.meta.url))
const name = (folder: string): string =>
  JSON.parse(readFileSync(`${packages}${folder}/package.json`, 'utf8')).name

export default defineConfig({
  resolve: {
    alias: Object.fromEntries(
      readdirSync(packages)
        .filter((folder) => existsSync(`${packages}${folder}/src/index.ts`))
        .map((folder) => [name(folder), `${packages}${folder}/src/index.ts`]),
    ),
  },
  test: {
    include: ['packages/*/test/**/*.test.ts', 'test/**/*.test.ts'],
  },
})
