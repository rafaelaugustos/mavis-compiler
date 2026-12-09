import * as ir from '@rafaelaugusto/typewing-ir'
import { codec } from './storage.js'
import { reject, eventName, expr, name, quote, statements, type Context } from './kotlin.js'

type Parent = 'box' | 'column' | 'row' | undefined
function control(value: ir.ControlValue, ctx: Context): string {
  if (value.kind !== 'binding') return `${expr(value, ctx)}, { ${expr(value, ctx)} = it }`
  const body = new ir.Writer()
  body.indent(() => statements(value.body, body, ctx, 'twEdit'))
  return `${expr(value.value, ctx)}, twEdit@{ ${name(value.parameter)} ->\n${body.toString()}}`
}
const horizontal = { start: 'Start', center: 'CenterHorizontally', end: 'End' }
const vertical = { start: 'Top', center: 'CenterVertically', end: 'Bottom' }

export function color(c: ir.Color): string {
  const hex = [Math.round(c.alpha * 255), c.red, c.green, c.blue]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `Color(0x${hex.toUpperCase()})`
}
const dp = (n: number) => `${n}.dp`
const pad = (e: ir.Edges) =>
  `.padding(start = ${dp(e.leading)}, top = ${dp(e.top)}, end = ${dp(e.trailing)}, bottom = ${dp(e.bottom)})`

/** Weight and alignment belong to the parent's scope, including at a child component call. */
function inParent(s: ir.Style, parent: Parent): string {
  if (parent === 'row')
    return (
      (s.width === 'fill' ? '.weight(1f)' : '') +
      (s.vertical ? `.align(Alignment.${vertical[s.vertical]})` : '')
    )
  if (parent === 'column')
    return (
      (s.height === 'fill' ? '.weight(1f)' : '') +
      (s.horizontal ? `.align(Alignment.${horizontal[s.horizontal]})` : '')
    )
  if (parent === 'box' && (s.vertical || s.horizontal)) {
    const y = { start: 'Top', center: 'Center', end: 'Bottom' }[s.vertical ?? 'center']
    const x = { start: 'Start', center: 'Center', end: 'End' }[s.horizontal ?? 'center']
    const alignment = y === 'Center' && x === 'Center' ? 'Center' : `${y}${x}`
    return `.align(Alignment.${alignment})`
  }
  return ''
}

function modifier(s: ir.Style, parent: Parent, base: string): string {
  let m = base + inParent(s, parent)
  if (s.margin) m += pad(s.margin)
  if (s.width === 'fill') m += '.fillMaxWidth()'
  else if (typeof s.width === 'number') m += `.width(${dp(s.width)})`
  if (s.height === 'fill') m += '.fillMaxHeight()'
  else if (typeof s.height === 'number') m += `.height(${dp(s.height)})`
  if (s.opacity !== undefined) m += `.alpha(${s.opacity}f)`
  if (s.glass) {
    const shape =
      s.glass.cornerRadius === undefined
        ? 'CircleShape'
        : `RoundedCornerShape(${dp(s.glass.cornerRadius)})`
    const surface = s.glass.tint
      ? color(s.glass.tint)
      : s.glass.variant === 'clear'
        ? 'Color.White.copy(alpha = 0.66f)'
        : 'Color.White.copy(alpha = 0.90f)'
    m += `.clip(${shape}).background(${surface})`
  } else {
    if (s.cornerRadius !== undefined) m += `.clip(RoundedCornerShape(${dp(s.cornerRadius)}))`
    if (s.background) m += `.background(${color(s.background)})`
  }
  if (s.padding) m += pad(s.padding)
  return m
}
function textStyle(s: ir.Style, alignment?: ir.Placement): string {
  const props: string[] = []
  if (s.color) props.push(`color = ${color(s.color)}`)
  if (s.fontSize !== undefined) props.push(`fontSize = ${s.fontSize}.sp`)
  if (s.fontWeight) props.push(`fontWeight = FontWeight(${s.fontWeight})`)
  if (alignment)
    props.push(
      `textAlign = TextAlign.${{ start: 'Start', center: 'Center', end: 'End' }[alignment]}`,
    )
  return props.length
    ? `TwTextStyle.current.merge(TextStyle(${props.join(', ')}))`
    : 'TwTextStyle.current'
}

interface Scope extends Context {
  components: Map<string, ir.Component>
}
/** A wrapping container constrains filling children to the space its content actually needs. */
function intrinsic(node: ir.Stack | ir.Layers, components: Scope['components']): string {
  const fills = (child: ir.View, extent: 'width' | 'height'): boolean => {
    if ('style' in child) return child.style[extent] === 'fill'
    if (child.kind === 'when') return [...child.then, ...child.else].some((v) => fills(v, extent))
    if (child.kind === 'each') return child.children.some((v) => fills(v, extent))
    if (child.kind === 'instance') {
      const shown = components.get(child.component)
      return !!shown && fills(shown.view, extent)
    }
    return false
  }
  const wrap = (extent: 'width' | 'height') =>
    node.style[extent] === undefined && node.children.some((c) => fills(c, extent))
  let size = ''
  if ((node.kind === 'layers' || node.axis === 'horizontal') && wrap('height'))
    size += '.height(IntrinsicSize.Min)'
  if ((node.kind === 'layers' || node.axis === 'vertical') && wrap('width'))
    size += '.width(IntrinsicSize.Max)'
  return size
}
interface BackAction {
  name: string
  optional?: boolean
}

export function view(
  node: ir.View,
  out: ir.Writer,
  scope: Scope,
  parent?: Parent,
  base = 'Modifier',
  back?: BackAction,
): void {
  const ctx = { ...scope, span: node.span }
  const read = (e: ir.Expression) => expr(e, ctx)
  const children = (list: ir.View[], inside: Parent, backAction?: BackAction) =>
    list.forEach((child) => view(child, out, ctx, inside, 'Modifier', backAction))
  const natural =
    node.kind === 'stack' || node.kind === 'layers' ? intrinsic(node, ctx.components) : ''
  const m = 'style' in node ? modifier(node.style, parent, base) + natural : base
  switch (node.kind) {
    case 'progress':
      out.line(`TwProgress(${read(node.label)}, ${m})`)
      break
    case 'form':
    case 'section': {
      const open =
        node.kind === 'form' ? `TwForm(${m}) {` : `TwSection(${read(node.title)}, ${m}) {`
      out.block(open, () => children(node.children, 'column'))
      break
    }
    case 'tabs': {
      const tabs = node.items.map(
        (t) => `TwTab(${quote(t.id)}, ${read(t.title)}, ${t.icon ? quote(t.icon) : 'null'})`,
      )
      const selection = node.selection ? control(node.selection, ctx) : 'null, null'
      out.block(`TwTabs(listOf(${tabs.join(', ')}), ${selection}, ${base}) { __twTab ->`, () => {
        out.block('when (__twTab) {', () => {
          for (const tab of node.items)
            out.block(`${quote(tab.id)} -> {`, () => view(tab.content, out, ctx))
          out.line('else -> Unit')
        })
      })
      break
    }
    case 'picture': {
      const asset = ctx.assets?.get(node)
      if (node.source.kind === 'asset' && !asset)
        reject(ctx, 'invalid-image', 'The bundled image was not resolved')
      const src = node.source.kind === 'asset' ? quote(asset?.path ?? '') : read(node.source.value)
      out.line(
        `TwPicture(${src}, ${node.source.kind === 'asset'}, ${read(node.alt)}, ${node.fit === 'cover'}, ${m})`,
      )
      break
    }
    case 'datePicker':
      out.line(`TwDatePicker(${control(node.value, ctx)}, ${read(node.label)}, ${m})`)
      break
    case 'navigation': {
      const route = node.destination
      if (!route) view(node.root, out, ctx, parent, base)
      else {
        out.line(`TwNavigation(${control(route.path, ctx)}, ${base}, root = {`)
        out.indent(() => view(node.root, out, ctx))
        const backName = route.item === '__twBack' ? '__twGoBack' : '__twBack'
        out.block(`}) { ${name(route.item)}, ${backName} ->`, () =>
          view(route.screen, out, ctx, undefined, 'Modifier', { name: backName }),
        )
      }
      break
    }
    case 'screen': {
      for (const r of node.requests ?? []) http(r, out, ctx)
      const background = node.background ? color(node.background) : 'Color.White'
      out.block(`Column(${base}.fillMaxSize().background(${background})) {`, () => {
        const bar = node.bar
        if (bar || back) {
          out.block(
            'Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {',
            () => {
              if (back)
                out.line(
                  back.optional
                    ? `${back.name}?.let { TwAction("Back", null, it) }`
                    : `TwAction("Back", null, ${back.name})`,
                )
              if (!bar) return
              barItems(bar.items, 'leading', out, ctx)
              if (!bar.isLarge)
                out.line(
                  `BasicText(${read(bar.title)}, Modifier.weight(1f), style = TwTextStyle.current.copy(fontSize = 20.sp, fontWeight = FontWeight.SemiBold))`,
                )
              else out.line('Spacer(Modifier.weight(1f))')
              barItems(bar.items, 'trailing', out, ctx)
            },
          )
          if (bar?.isLarge)
            out.line(
              `BasicText(${read(bar.title)}, Modifier.padding(16.dp), style = TwTextStyle.current.copy(fontSize = 30.sp, fontWeight = FontWeight.Bold))`,
            )
        }
        if (node.search)
          out.line(`TwSearch(${control(node.search.text, ctx)}, ${read(node.search.hint)})`)
        const content = () =>
          out.block('Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {', () =>
            view(node.content, out, ctx, 'box'),
          )
        if (node.requests?.some((r) => r.refreshable))
          out.block('TwRefresh(__twRefresh) {', content)
        else content()
      })
      for (const modal of node.presentations ?? []) {
        const open = control(modal.open, ctx)
        if (modal.kind === 'sheet')
          out.block(`TwSheet(${open}) {`, () => view(modal.content, out, ctx))
        else
          out.block(
            `TwAlert(${open}, ${read(modal.title)}, ${read(modal.message)}, ${read(modal.confirmText)}, ${read(modal.cancelText)}) twConfirm@{`,
            () => statements(modal.confirm, out, ctx, 'twConfirm'),
          )
      }
      break
    }
    case 'list': {
      const rows = node.rows
      const item = name(rows.item)
      out.block(`androidx.compose.foundation.lazy.LazyColumn(${m}) {`, () => {
        const items = read(rows.items)
        out.line(`val __twRows = ${items}`)
        out.block(`items(count = __twRows.size, key = { __twIndex ->`, () => {
          out.line(`val ${item} = __twRows[__twIndex]`)
          if (rows.index) out.line(`val ${name(rows.index)} = __twIndex.toLong()`)
          out.line(read(rows.key!))
        })
        out.block(') { __twIndex ->', () => {
          out.line(`val ${item} = __twRows[__twIndex]`)
          if (rows.index) out.line(`val ${name(rows.index)} = __twIndex.toLong()`)
          children(rows.children, undefined)
        })
      })
      break
    }
    case 'picker':
      out.line(
        `TwPicker(${control(node.selection, ctx)}, ${read(node.options)}, ${read(node.label)}, ${m})`,
      )
      break
    case 'layers':
    case 'stack':
    case 'scroll': {
      const body = () => {
        if (node.kind === 'scroll') {
          const scroll = node.axis === 'vertical' ? 'verticalScroll' : 'horizontalScroll'
          out.block(`Box(${m}.${scroll}(rememberScrollState())) {`, () =>
            view(node.content, out, ctx, 'box'),
          )
        } else if (node.kind === 'layers') {
          out.block(`Box(${m}, contentAlignment = Alignment.Center) {`, () =>
            children(node.children, 'box'),
          )
        } else {
          const column = node.axis === 'vertical'
          const container = column ? 'Column' : 'Row'
          const align = column
            ? 'horizontalAlignment = Alignment.CenterHorizontally'
            : 'verticalAlignment = Alignment.CenterVertically'
          const space = column ? 'verticalArrangement' : 'horizontalArrangement'
          out.block(
            `${container}(${m}, ${align}, ${space} = Arrangement.spacedBy(${dp(node.spacing)})) {`,
            () => children(node.children, column ? 'column' : 'row'),
          )
        }
      }
      if (node.style.color || node.style.fontWeight || node.style.fontSize)
        out.block(`CompositionLocalProvider(TwTextStyle provides ${textStyle(node.style)}) {`, body)
      else body()
      break
    }
    case 'text':
      out.line(
        `BasicText(${read(node.content)}, modifier = ${m}, style = ${textStyle(node.style, node.alignment)}, maxLines = ${node.wraps ? 'Int.MAX_VALUE' : '1'}, overflow = TextOverflow.Ellipsis)`,
      )
      break
    case 'image':
      out.line(
        `TwIcon(${quote(node.source.name)}, ${m}, ${node.tint ? color(node.tint) : 'TwAccent'}, ${quote(node.source.name)})`,
      )
      break
    case 'button':
      out.block(
        `TwButton(${read(node.label)}, ${m}, ${textStyle(node.style)}${node.disabled ? `, enabled = !(${read(node.disabled)})` : ''}) twClick@{`,
        () => statements(node.action, out, ctx, 'twClick'),
      )
      break
    case 'input':
      if (node.secure || node.keyboard || node.submit || node.submitLabel || node.error) {
        const keyboard = { text: 'Text', email: 'Email', number: 'Number', decimal: 'Decimal' }[
          node.keyboard ?? 'text'
        ]
        const ime = node.submitLabel ?? 'done'
        const submit = node.submit ? 'twSubmit@{' : 'null)'
        out.line(
          `TwFormInput(${control(node.text, ctx)}, ${read(node.hint)}, ${m}, ${textStyle(node.style)}, ${!!node.secure}, androidx.compose.ui.text.input.KeyboardType.${node.secure && keyboard === 'Text' ? 'Password' : node.secure && keyboard === 'Number' ? 'NumberPassword' : keyboard}, androidx.compose.ui.text.input.ImeAction.${ime[0]!.toUpperCase() + ime.slice(1)}, ${node.error ? read(node.error) : '""'}, ${submit}`,
        )
        if (node.submit) {
          out.indent(() => statements(node.submit!, out, ctx, 'twSubmit'))
          out.line('})')
        }
        break
      }
      out.line(
        `TwInput(${control(node.text, ctx)}, ${read(node.hint)}, ${m}, ${textStyle(node.style)}${node.multiline ? ', multiline = true' : ''})`,
      )
      break
    case 'toggle':
      out.line(`TwToggle(${control(node.on, ctx)}, ${m})`)
      break
    case 'when':
      out.block(`if (${read(node.condition)}) {`, () => children(node.then, parent, back))
      if (node.else.length) out.block('else {', () => children(node.else, parent, back))
      break
    case 'each': {
      const indexed = node.index !== undefined
      const lambda = indexed
        ? `forEachIndexed { __twIndex, ${name(node.item)} ->`
        : `forEach { ${name(node.item)} ->`
      out.block(`${read(node.items)}.${lambda}`, () => {
        if (indexed) out.line(`val ${name(node.index!)} = __twIndex.toLong()`)
        if (node.key) out.block(`key(${read(node.key)}) {`, () => children(node.children, parent))
        else children(node.children, parent)
      })
      break
    }
    case 'instance': {
      const target = scope.components.get(node.component)!
      const root = target.view
      const parentModifier = 'style' in root ? base + inParent(root.style, parent) : base
      out.line(`${name(node.component)}(`)
      out.indent(() => {
        out.line(`__twModifier = ${parentModifier},`)
        if (back) out.line(`__twBack = ${back.name},`)
        for (const arg of node.props) out.line(`${name(arg.name)} = ${read(arg.value)},`)
        for (const handler of node.handlers) {
          const event = target.events.find((e) => e.name === handler.event)!
          const args = event.parameters.map((_, i) =>
            handler.parameters[i] ? name(handler.parameters[i]!) : '_',
          )
          out.line(
            `${name(eventName(handler.event))} = twHandler@{${args.length ? ' ' + args.join(', ') + ' ->' : ''}`,
          )
          out.indent(() => statements(handler.body, out, ctx, 'twHandler'))
          out.line('},')
        }
      })
      out.line(')')
      break
    }
  }
}
function http(r: ir.HttpRequest, out: ir.Writer, ctx: Scope): void {
  out.line(`${r.refreshable ? 'val __twRefresh = ' : ''}TwRequest(`)
  out.indent(() => {
    out.line(
      `${quote(r.method)}, ${expr(r.url, ctx)}, ${r.query ? expr(r.query, ctx) : 'null'}, ${r.trigger ? `(${expr(r.trigger, ctx)}).toDouble()` : '0.0'},`,
    )
    out.line(
      `body = { ${r.body ? `${codec(r.body.type, ctx)}.encode(${expr(r.body, ctx)}, true).toString()` : 'null'} },`,
    )
    if (r.response) {
      const control = r.response
      const value = ir.controlRead(control)
      out.line('receive = twReceive@{ __twJSON ->')
      out.indent(() => {
        const decoded = `${codec(value.type, ctx)}.decode(kotlinx.serialization.json.Json.parseToJsonElement(__twJSON), true)`
        if (control.kind === 'binding') {
          out.line(`val ${name(control.parameter)} = ${decoded}`)
          statements(control.body, out, ctx, 'twReceive')
        } else out.line(`${expr(control, ctx)} = ${decoded}`)
      })
      out.line('},')
    } else out.line('receive = { _ -> },')
    for (const [event, count] of [
      ['start', 0],
      ['success', 0],
      ['fieldError', 2],
      ['error', 1],
    ] as const) {
      const handler = r.handlers.find((h) => h.event === event)
      const args = Array.from({ length: count }, (_, i) =>
        handler?.parameters[i] ? name(handler.parameters[i]!) : '_',
      )
      out.line(`${event} = twEvent@{${args.length ? ' ' + args.join(', ') + ' ->' : ''}`)
      if (handler) out.indent(() => statements(handler.body, out, ctx, 'twEvent'))
      out.line('},')
    }
  })
  out.line(')')
}

function barItems(
  entries: ir.BarEntry[],
  side: ir.BarItem['placement'],
  out: ir.Writer,
  ctx: Scope,
): void {
  const matches = (item: ir.BarEntry): boolean =>
    item.kind === 'item' ? item.placement === side : [...item.then, ...item.else].some(matches)
  for (const item of entries.filter(matches)) {
    if (item.kind === 'when') {
      out.block(`if (${expr(item.condition, ctx)}) {`, () => barItems(item.then, side, out, ctx))
      if (item.else.some(matches)) out.block('else {', () => barItems(item.else, side, out, ctx))
      continue
    }
    const icon = item.icon?.kind === 'symbol' ? item.icon.name : item.icon?.action
    const label = item.label
      ? expr(item.label, ctx)
      : quote(icon ? icon[0]!.toUpperCase() + icon.slice(1) : '')
    out.block(
      `TwAction(${label}, ${icon ? quote(icon) : 'null'}${item.disabled ? `, enabled = !(${expr(item.disabled, ctx)})` : ''}) twClick@{`,
      () => statements(item.action, out, ctx, 'twClick'),
    )
  }
}
