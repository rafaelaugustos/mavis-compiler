/**
 * What the app does with a link that opens it, a URL of its own scheme or of one of its domains,
 * as `mavis.json` names them. A notification that is opened and carries a `link` opens it too.
 * It is called in the component the app opens on.
 */
export function onLink(_open: (url: string) => void): void {}
