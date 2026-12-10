/**
 * Marks a component state initializer for app-local persistence in the generated native app.
 * A `secure` value, such as a token, is kept in the Keychain on iOS and sealed with a key of the
 * Android Keystore.
 */
export function stored<T>(_key: string, initial: T, _options?: { secure?: boolean }): T {
  return initial
}
