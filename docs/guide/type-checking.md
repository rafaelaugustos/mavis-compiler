---
title: 'Type checking'
description: 'The script and the template are checked by TypeScript, with errors at their line in the .vue file.'
---

# Type checking

The React frontend checks TSX directly, including typed JSX attributes, component props and callback arguments. Diagnostics point into the original TSX or imported stylesheet. See the [React guide](/guide/react).

In Vue, before anything is translated, the component is checked by TypeScript: the script, and every expression of the template with refs unwrapped as a template unwraps them. A component with a type error is not compiled, and the error points at the `.vue` file:

```vue
<Text :text="`Total: ${total}`" />
<Button text="Add" @click="count = 'one'" />
```

```
src/Total.vue:9:29: error: TS2304: Cannot find name 'total'. [typescript]
src/Total.vue:10:30: error: TS2322: Type 'string' is not assignable to type 'number'. [typescript]
```

Types are also what the output is built from. The Swift type of a state is the type TypeScript gave its `ref`.
