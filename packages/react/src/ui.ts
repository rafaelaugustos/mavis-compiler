import { createElement, type ReactNode } from 'react'
import type { StandardAction, SymbolName } from '@rafaelaugusto/typewing-ir'

type Size = string | number
type Edges = Partial<
  Record<`${'margin' | 'padding'}${'' | 'Top' | 'Right' | 'Bottom' | 'Left'}`, Size>
>
interface Style extends Edges {
  maxWidth?: string
  width?: Size
  height?: Size
  horizontalAlignment?: string
  verticalAlignment?: string
  backgroundColor?: string
  borderRadius?: Size
  opacity?: Size
  color?: string
  tintColor?: string
  fontSize?: Size
  fontWeight?: Size
  textAlignment?: string
  textWrap?: boolean | string
}
interface Layout extends Style {
  className?: string
  style?: Style
  children?: ReactNode
  row?: Size
  col?: Size
  rowSpan?: Size
  colSpan?: Size
}
type Axis = { axis?: 'vertical' | 'horizontal' }
type Tracks = { rows?: string; columns?: string }
type Caption = { text?: string | number | boolean }
type Click = { onClick?: () => void; disabled?: boolean }

function primitive<Props extends object = Layout>(tag: string) {
  return (props: Props) => createElement(tag, props)
}
type NavigationProps<Route extends string | number | object> = Layout &
  ({ path?: never; onChange?: never } | { path: Route[]; onChange: (path: Route[]) => void })
export function Navigation<Route extends string | number | object>(props: NavigationProps<Route>) {
  return createElement<NavigationProps<Route>>('Navigation', props)
}
type Focus = { focused?: boolean; onFocus?: () => void; onBlur?: () => void }
type StringControl = { value: string; onChange: (value: string) => void }
export const Tabs = primitive<Layout & (StringControl | { value?: never; onChange?: never })>(
  'Tabs',
)
export const Tab = primitive<Layout & { id: string; title: string; icon?: SymbolName }>('Tab')
export const TextArea = primitive<
  Layout & StringControl & Focus & { placeholder?: string; minLines?: number; maxLines?: number }
>('TextArea')
export const Search = primitive<StringControl & { placeholder?: string }>('Search')
export const DatePicker = primitive<Layout & StringControl & { label: string }>('DatePicker')
export const Image = primitive<
  Layout & { src: string; assets?: string[]; alt?: string; fit?: 'contain' | 'cover' }
>('Image')
export const Screen = primitive<Layout & { toolbarHidden?: boolean; backButtonHidden?: boolean }>(
  'Screen',
)
export const Toolbar = primitive<Layout & { title?: string; largeTitle?: boolean }>('Toolbar')
export const Action = primitive<
  Layout &
    Caption &
    Click & { action?: StandardAction; icon?: SymbolName; placement?: 'start' | 'end' }
>('Action')
export const List = primitive<
  Layout & {
    initialAnchor?: 'start' | 'end'
    followEnd?: boolean
    scrollTo?: string | number
    scrollAlign?: 'start' | 'center' | 'end'
    scrollTrigger?: number
  }
>('List')
export const Picker = primitive<
  Layout & { label: string; options: string[]; value: string; onChange: (value: string) => void }
>('Picker')
type ResponseBinding<T> = { value: T; onChange: (value: T) => void }
type Write = { trigger: number } & (
  { method: 'POST' | 'PATCH'; body: unknown } | { method: 'DELETE'; body?: never }
)
type RequestProps<T> = {
  url: string
  onStart?: () => void
  onSuccess?: () => void
  onError?: (message: string) => void
  onFieldError?: (field: string, message: string) => void
} & (
  | ({
      method?: 'GET'
      query?: string
      trigger?: number
      refreshable?: boolean
    } & ResponseBinding<T>)
  | (Write & (ResponseBinding<T> | { value?: never; onChange?: never }))
)
export function Request<T>(props: RequestProps<T>) {
  return createElement<RequestProps<T>>('Request', props)
}
export const Form = primitive('Form')
export const Section = primitive<Layout & { title: string }>('Section')
export const Progress = primitive<Layout & { label?: string }>('Progress')
type Presentation = { open: boolean; onChange: (open: boolean) => void }
export const Alert = primitive<
  Presentation & {
    title: string
    message?: string
    confirmText?: string
    cancelText?: string
    onConfirm?: () => void
  }
>('Alert')
export const Sheet = primitive<Presentation & { children: ReactNode }>('Sheet')
export const Column = primitive<Layout & { spacing?: Size }>('Column')
export const Row = primitive<Layout & { spacing?: Size }>('Row')
export const Stack = primitive<Layout & Axis & { spacing?: Size }>('Stack')
export const Box = primitive('Box')
export const Grid = primitive<Layout & Tracks>('Grid')
export const Scroll = primitive<Layout & Axis>('Scroll')
export const Glass = primitive<
  Layout &
    Tracks & {
      radius?: Size
      variant?: 'regular' | 'clear'
      interactive?: boolean
      fallback?: 'blur'
      tint?: string
    }
>('Glass')
export const GlassGroup = primitive<Layout & Tracks & { spacing?: Size }>('GlassGroup')
export const Text = primitive<Layout & Caption>('Text')
export const Pressable = primitive<
  Layout & Click & { accessibilityLabel: string; children: ReactNode }
>('Pressable')
export const Button = primitive<Layout & Caption & Click>('Button')
export const Icon = primitive<Layout & { name: SymbolName }>('Icon')
export const Input = primitive<
  Layout &
    StringControl &
    Focus & {
      placeholder?: string
      secure?: boolean
      keyboard?: 'text' | 'email' | 'number' | 'decimal'
      submitLabel?: 'done' | 'go' | 'next' | 'search' | 'send'
      onSubmit?: () => void
      error?: string
    }
>('Input')
export const Toggle = primitive<
  Layout & { checked: boolean; onChange: (checked: boolean) => void }
>('Toggle')

/** The one-based numeric range used by the native list layouts. */
export function range(count: number): number[] {
  return Array.from({ length: count }, (_, i) => i + 1)
}
