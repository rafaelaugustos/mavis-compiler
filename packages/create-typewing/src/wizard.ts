import * as prompts from '@clack/prompts'
import {
  FRAMEWORKS,
  PLANNED,
  PLATFORMS,
  parseFramework,
  refuseName,
  type Choices,
  type Platform,
} from './choices.js'
import { appName } from './project.js'

export interface Answers extends Choices {
  /** Whether the packages of the project are installed as soon as it is written. */
  install: boolean
}

/** What the command line already said, which is not asked again. */
export type Given = Partial<Answers> & Pick<Answers, 'manager'>

class Cancelled extends Error {}

async function answer<Value>(
  given: Value | undefined,
  question: () => Promise<Value | symbol>,
): Promise<Value> {
  if (given !== undefined) return given
  const value = await question()
  if (typeof value === 'symbol') throw new Cancelled()
  return value as Value
}

const options = <Name extends string>(named: Record<Name, { label: string; hint: string }>) =>
  (Object.keys(named) as Name[]).map((value) => ({ value, ...named[value] }))

/**
 * Asks for what a project is and was not said. `refuse` says why a name cannot be used, so the
 * question about it is not left until it can. Nothing comes back when the questions are left.
 */
export async function ask(
  given: Given,
  refuse: (name: string) => string | undefined,
): Promise<Answers | undefined> {
  prompts.intro('Typewing: a Vue or React project for native UI')
  try {
    const name = await answer<string>(given.name, () =>
      prompts.text({
        message: 'What is the project called?',
        placeholder: 'my-app',
        validate: (value) => refuseName(value ?? '') ?? refuse(value ?? ''),
      }),
    )
    const platforms = await answer<Platform[]>(given.platforms, () =>
      prompts.multiselect<Platform>({
        message: 'Where does it run?',
        options: options(PLATFORMS),
        initialValues: ['mobile'],
        required: true,
      }),
    )
    const framework = await answer<string>(given.framework, () =>
      prompts.select<string>({
        message: 'What is it written in?',
        options: [
          ...options(FRAMEWORKS),
          ...options(PLANNED).map((planned) => ({
            ...planned,
            hint: `${planned.hint}, planned`,
            disabled: true,
          })),
        ],
      }),
    )
    const install = await answer<boolean>(given.install, () =>
      prompts.confirm({ message: `Install its packages now, with ${given.manager}?` }),
    )
    const answers = { ...given, name, platforms, framework: parseFramework(framework), install }
    prompts.note(summary(answers), 'The project')
    return answers
  } catch (error) {
    if (!(error instanceof Cancelled)) throw error
    prompts.cancel('Nothing was written.')
    return undefined
  }
}

function summary({ name, platforms, framework, manager, install }: Answers): string {
  return [
    `Project    ${name}, the app ${appName(name)}`,
    `Runs on    ${platforms.map((platform) => PLATFORMS[platform].hint).join(' · ')}`,
    `Written in ${FRAMEWORKS[framework].label}, with ${FRAMEWORKS[framework].hint}`,
    `Packages   ${manager}, ${install ? 'installed now' : 'to install later'}`,
  ].join('\n')
}
