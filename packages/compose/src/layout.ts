/**
 * Where each file of an app goes, after Google's guide to app architecture: the app's own
 * package holds where it starts, `ui` its composables and the state holders behind them, `model`
 * the classes of its data, and `data` what reads and writes that data outside the app. What the
 * composables are drawn with is `designsystem`, and the functions their expressions call `util`.
 * What the app writes in Kotlin by hand, its natives, is `platform`.
 */
export type Layer = 'ui' | 'model' | 'designsystem' | 'data' | 'util' | 'platform'

/** The package of views written without an app, which the project they are copied into keeps. */
export const VIEWS_PACKAGE = 'mavis.generated'

const KEYWORDS = new Set(
  [
    'abstract as assert boolean break byte case catch char class const continue default do',
    'double else enum extends false final finally float for fun goto if implements import in',
    'instanceof int interface is long native new null object package private protected public',
    'return short static strictfp super switch synchronized this throw throws transient true',
    'try typealias typeof val var void volatile when while _',
  ]
    .join(' ')
    .split(' '),
)

/**
 * The package an app's code is in: its identifier, with each part made a name that both Kotlin
 * and the Java of Android's resources accept, as Java's own naming conventions do it.
 */
export function kotlinPackage(identifier: string): string {
  return identifier
    .split('.')
    .map((part) => {
      const named = part.replace(/[^A-Za-z0-9_]/g, '_')
      const started = /^[A-Za-z_]/.test(named) ? named : '_' + named
      return KEYWORDS.has(started) ? started + '_' : started
    })
    .join('.')
}

/** The folder of a package, below `src/main/kotlin`. */
export const folder = (name: string) => name.replaceAll('.', '/')
