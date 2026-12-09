/** Marks a component state initializer for app-local persistence in the generated native app. */
export function stored<T>(_key: string, initial: T): T {
  return initial
}
