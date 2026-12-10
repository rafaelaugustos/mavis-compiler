import type { Diagnostic } from './diagnostic.js'
import type { Span } from './span.js'

/** What natives may ask the person for, by the names that every platform shares. */
export const PERMISSIONS = [
  'camera',
  'microphone',
  'location',
  'photos',
  'contacts',
  'calendar',
  'bluetooth',
  'motion',
  'biometrics',
  'speech',
] as const

export type Permission = (typeof PERMISSIONS)[number]

/** A Swift package that the Swift written for natives imports libraries of. */
export interface SwiftPackage {
  url: string
  /** The lowest version to take, up to the next major one. */
  from: string
  products: string[]
}

/** What the natives of one file need from the project that an app is generated into. */
export interface NativeRequirements {
  /** What the person is asked for, each with the reason that iOS shows. */
  permissions: { name: Permission; reason: string }[]
  swiftPackages: SwiftPackage[]
  /** Gradle coordinates, as group:artifact:version, for Android and for the desktop. */
  dependencies: { android: string[]; desktop: string[] }
  /** Android permissions that no shared name covers, as android.permission.VIBRATE. */
  androidPermissions: string[]
  /** What the Android manifest gives the app, as an API key that an SDK reads. */
  androidMetadata: { name: string; value: string }[]
  span: Span
}

/**
 * The requirements of every file, once each, for the project of one platform: what two files ask
 * of it differently is refused.
 */
export function mergeRequirements(
  all: readonly NativeRequirements[],
  diagnostics: Diagnostic[],
  platform: 'swift' | 'android' | 'desktop',
): Omit<NativeRequirements, 'span'> {
  const permissions = new Map<Permission, string>()
  const packages = new Map<string, SwiftPackage & { span: Span }>()
  const coordinates = new Map<string, { version: string; span: Span }>()
  const merged: Omit<NativeRequirements, 'span'> = {
    permissions: [],
    swiftPackages: [],
    dependencies: { android: [], desktop: [] },
    androidPermissions: [],
    androidMetadata: [],
  }
  const conflict = (span: Span, message: string) =>
    diagnostics.push({ code: 'conflicting-requirement', message, span })
  for (const each of all) {
    for (const { name, reason } of each.permissions) {
      if (!permissions.has(name)) permissions.set(name, reason)
    }
    for (const wanted of platform === 'swift' ? each.swiftPackages : []) {
      const known = packages.get(wanted.url)
      if (!known) {
        packages.set(wanted.url, { ...wanted, products: [...wanted.products], span: each.span })
        continue
      }
      if (known.from !== wanted.from) {
        conflict(
          each.span,
          `${wanted.url} is asked for from ${wanted.from} here and from ${known.from} in ${known.span.file}`,
        )
      }
      for (const product of wanted.products) {
        if (!known.products.includes(product)) known.products.push(product)
      }
    }
    if (platform !== 'swift') {
      for (const coordinate of each.dependencies[platform]) {
        const library = coordinate.slice(0, coordinate.lastIndexOf(':'))
        const version = coordinate.slice(coordinate.lastIndexOf(':') + 1)
        const known = coordinates.get(library)
        if (known && known.version !== version) {
          conflict(
            each.span,
            `${library} is asked for at ${version} here and at ${known.version} in ${known.span.file}`,
          )
          continue
        }
        coordinates.set(library, { version, span: each.span })
        if (!merged.dependencies[platform].includes(coordinate))
          merged.dependencies[platform].push(coordinate)
      }
    }
    if (platform !== 'android') continue
    for (const permission of each.androidPermissions) {
      if (!merged.androidPermissions.includes(permission))
        merged.androidPermissions.push(permission)
    }
    for (const entry of each.androidMetadata) {
      const known = merged.androidMetadata.find(({ name }) => name === entry.name)
      if (!known) merged.androidMetadata.push(entry)
      else if (known.value !== entry.value)
        conflict(each.span, `${entry.name} is given two values in the Android manifest`)
    }
  }
  merged.permissions = [...permissions].map(([name, reason]) => ({ name, reason }))
  merged.swiftPackages = [...packages.values()].map(({ url, from, products }) => ({
    url,
    from,
    products,
  }))
  return merged
}
