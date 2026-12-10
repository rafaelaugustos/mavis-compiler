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

/** The keys of an Apple Info.plist that give the reason each permission is asked for. */
export const USAGE_KEYS: Readonly<Record<Permission, readonly string[]>> = {
  camera: ['NSCameraUsageDescription'],
  microphone: ['NSMicrophoneUsageDescription'],
  location: ['NSLocationUsageDescription', 'NSLocationWhenInUseUsageDescription'],
  photos: ['NSPhotoLibraryUsageDescription'],
  contacts: ['NSContactsUsageDescription'],
  calendar: ['NSCalendarsUsageDescription', 'NSCalendarsFullAccessUsageDescription'],
  bluetooth: ['NSBluetoothAlwaysUsageDescription'],
  motion: ['NSMotionUsageDescription'],
  biometrics: ['NSFaceIDUsageDescription'],
  speech: ['NSSpeechRecognitionUsageDescription'],
}

/** The usage keys of the permissions asked for, as the entries of a plist's dictionary. */
export function usageEntries(permissions: readonly { name: Permission; reason: string }[]): string {
  const escaped = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return permissions
    .flatMap(({ name, reason }) =>
      USAGE_KEYS[name].map((key) => `<key>${key}</key><string>${escaped(reason)}</string>`),
    )
    .join('\n')
}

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
  /** Maven repositories that Gradle takes them from, besides Google's and Maven Central. */
  repositories: string[]
  /** Android permissions that no shared name covers, as android.permission.VIBRATE. */
  androidPermissions: string[]
  /** What the Android manifest gives the app, as an API key that an SDK reads. */
  androidMetadata: { name: string; value: string }[]
  /** The schemes of the links that come back to an Android app, as the redirect of a sign in. */
  androidSchemes?: string[]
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
  const permissions = new Map<Permission, { reason: string; span: Span }>()
  const packages = new Map<string, SwiftPackage & { span: Span }>()
  const coordinates = new Map<string, { version: string; span: Span }>()
  const merged: Omit<NativeRequirements, 'span'> = {
    permissions: [],
    swiftPackages: [],
    dependencies: { android: [], desktop: [] },
    repositories: [],
    androidPermissions: [],
    androidMetadata: [],
  }
  const conflict = (span: Span, message: string) =>
    diagnostics.push({ code: 'conflicting-requirement', message, span })
  for (const each of all) {
    for (const { name, reason } of each.permissions) {
      const known = permissions.get(name)
      if (!known) permissions.set(name, { reason, span: each.span })
      else if (known.reason !== reason)
        conflict(
          each.span,
          `${name} is asked for with another reason here than in ${known.span.file}: give it one`,
        )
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
      for (const url of each.repositories) {
        if (!merged.repositories.includes(url)) merged.repositories.push(url)
      }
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
    for (const scheme of each.androidSchemes ?? []) {
      merged.androidSchemes ??= []
      if (!merged.androidSchemes.includes(scheme)) merged.androidSchemes.push(scheme)
    }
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
  merged.permissions = [...permissions].map(([name, { reason }]) => ({ name, reason }))
  merged.swiftPackages = [...packages.values()].map(({ url, from, products }) => ({
    url,
    from,
    products,
  }))
  return merged
}
