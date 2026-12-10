/**
 * What the app does when the system wakes it in the background, every `minutes` at the earliest:
 * a background refresh on iOS, and periodic work of WorkManager on Android, which runs it every
 * 15 minutes at the most often. It is called in the component the app opens on, and reads and
 * changes stores.
 */
export function onBackgroundRefresh(_minutes: number, _run: () => Promise<void> | void): void {}
