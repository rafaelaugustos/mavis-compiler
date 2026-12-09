type Callbacks<T> = {
  onData?: (value: T) => void
  onStart?: () => void
  onSuccess?: () => void
  onError?: (message: string) => void
  onFieldError?: (field: string, message: string) => void
}
type Options<T> = Callbacks<T> &
  (
    | { method?: 'GET'; query?: string; body?: never; onData: (value: T) => void }
    | { method: 'POST' | 'PATCH'; body: unknown; query?: never }
    | { method: 'DELETE'; body?: never; query?: never }
  )

/** Compile an event or component method to an on-demand native HTTP request. */
export function request<T = void>(_url: string, _options: Options<T>): void {
  throw new Error('request() runs in the generated native application')
}
