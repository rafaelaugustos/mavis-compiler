type Callbacks<Props> = {
  [
    Name in keyof Props as Name extends `on${infer Event}` ? Uncapitalize<Event> : never
  ]-?: NonNullable<Props[Name]> extends (...values: infer Values) => void ? Values : never
}

/**
 * A view that each target implements by hand: a SwiftUI view in a .swift file and a composable in
 * a .kt file, beside the file that declares it. A prop named on and an event, as in onChange, is
 * a callback that the view calls.
 */
export interface NativeView<Props extends object> {
  (props: Props): null
  readonly props: Props
  readonly events: Callbacks<Props>
}

/**
 * Views that a native view is given to show where it chooses: `children` is what is written
 * between its tags, and any other name is a named slot.
 */
export type Slot = unknown

const elsewhere = (): never => {
  throw new Error('A native runs in the generated native application')
}

/** Declares a native view, by the type of its props: `export const MapView = nativeView<{ ... }>()`. */
export function nativeView<Props extends object>(): NativeView<Props> {
  return elsewhere as unknown as NativeView<Props>
}

/** Declares a native function, by its type: `export const vibrate = nativeFunction<() => void>()`. */
export function nativeFunction<Signature extends (...values: never[]) => unknown>(): Signature {
  return elsewhere as unknown as Signature
}
