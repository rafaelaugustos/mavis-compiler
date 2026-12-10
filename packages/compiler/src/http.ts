type Callbacks<T> = {
  onData?: (value: T) => void
  onStart?: () => void
  onSuccess?: () => void
  onError?: (message: string) => void
  onFieldError?: (field: string, message: string) => void
}
type Headers = { headers?: Record<string, string> }
type Options<T> = Callbacks<T> &
  Headers &
  (
    | { method?: 'GET'; query?: string; body?: never; onData: (value: T) => void }
    | { method: 'POST' | 'PATCH'; body: unknown; query?: never }
    | { method: 'DELETE'; body?: never; query?: never }
  )

/** Compile an event or component method to an on-demand native HTTP request. */
export function request<T = void>(_url: string, _options: Options<T>): void {
  throw new Error('request() runs in the generated native application')
}

/** The files to send by the name of their field, each the `file:` URL that pickPhoto gives. */
type Files = Record<string, string>
type FetchOptions = Headers &
  (
    | { method?: 'GET'; query?: string; body?: never; files?: never; offline?: boolean }
    | { method: 'POST' | 'PATCH'; body: unknown; query?: never; files?: Files }
    | { method: 'POST' | 'PATCH'; body?: unknown; query?: never; files: Files }
    | { method: 'DELETE'; body?: never; query?: never; files?: never }
  )

/**
 * Compile an awaited native HTTP request whose JSON answer is read as `T`. With `files` it is
 * multipart: each field of the body is a field of its own, beside each file. It fails with the
 * `message` of the answer, `HTTP <status>`, or what went wrong on the way. With `offline: true`
 * a GET answers with its last answer when the network fails.
 */
export function fetchJson<T = void>(_url: string, _options?: FetchOptions): Promise<T> {
  throw new Error('fetchJson() runs in the generated native application')
}
