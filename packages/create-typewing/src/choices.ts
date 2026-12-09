/** Where a project runs, in the words of `typewing build --platform`. */
export const PLATFORMS = {
  mobile: { label: 'iOS', hint: 'iPhone and iPad' },
  desktop: { label: 'macOS', hint: 'Mac' },
  android: { label: 'Android', hint: 'Jetpack Compose' },
  'compose-desktop': { label: 'Compose Desktop', hint: 'Desktop JVM' },
} as const

export type Platform = keyof typeof PLATFORMS

/** What a project is written in, with what it opens on and what its sources import. */
export const FRAMEWORKS = {
  vue: {
    label: 'Vue',
    hint: 'Typewing components',
    entry: 'src/App.vue',
    packages: { vue: '^3.5.47' },
  },
  react: {
    label: 'React',
    hint: 'TSX with Typewing components',
    entry: 'src/App.tsx',
    packages: { react: '^18.3.1', '@types/react': '^18.3.32' },
  },
} as const

export type Framework = keyof typeof FRAMEWORKS

/** What a project is to be written in too. They are shown, and cannot be chosen yet. */
export const PLANNED = {
  dart: { label: 'Dart', hint: 'Typewing components' },
} as const

export const MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'] as const

export type Manager = (typeof MANAGERS)[number]

export interface Choices {
  /** What the folder and the package are called, as in `my-app`. */
  name: string
  platforms: Platform[]
  framework: Framework
  manager: Manager
}

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

/** Why a project cannot be called this, or nothing when it can. */
export function refuseName(name: string): string | undefined {
  if (NAME.test(name)) return undefined
  return 'A project is called by lowercase letters, digits and dashes, starting with a letter'
}

function among<Name extends string>(names: readonly Name[], given: string): Name | undefined {
  return names.find((name) => name === given)
}

const keys = <Key extends string>(record: Record<Key, unknown>) => Object.keys(record) as Key[]

/** The platforms of `mobile,desktop`, each once and in the order they are listed here. */
export function parsePlatforms(given: string): Platform[] {
  const asked = given.split(',').map((name) => name.trim())
  const unknown = asked.find((name) => !among(keys(PLATFORMS), name))
  if (unknown !== undefined || given.trim() === '') {
    throw new Error(
      `--platforms takes mobile, desktop, android or compose-desktop, separated by commas, and not ${given}`,
    )
  }
  return keys(PLATFORMS).filter((name) => asked.includes(name))
}

export function parseFramework(given: string): Framework {
  const framework = among(keys(FRAMEWORKS), given)
  if (framework) return framework
  const planned = among(keys(PLANNED), given)
  const ready = keys(FRAMEWORKS).map((name) => FRAMEWORKS[name].label)
  throw new Error(
    planned
      ? `${PLANNED[planned].label} is planned and not there yet: today a project is written in ${ready.join(' or ')}`
      : `--framework is ${keys(FRAMEWORKS).join(' or ')}, and not ${given}`,
  )
}

export function parseManager(given: string): Manager {
  const manager = among(MANAGERS, given)
  if (!manager) throw new Error(`--package-manager is ${MANAGERS.join(', ')}, and not ${given}`)
  return manager
}

/** The package manager that started the creator, which says who it is to what it runs. */
export function detectManager(userAgent = process.env.npm_config_user_agent ?? ''): Manager {
  return among(MANAGERS, userAgent.split('/')[0] ?? '') ?? 'npm'
}
