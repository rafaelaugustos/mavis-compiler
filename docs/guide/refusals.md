---
title: 'Refusals'
description: 'What cannot be translated is named, with its file, line and column, and nothing is written.'
---

# Refusals

When Typewing meets code it does not translate yet, the build stops there:

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visits = ref(0)

function visit() {
  visits.value = Math.min(visits.value + 1, 99)
}
</script>

<template>
  <StackLayout>
    <Label :text="`Visits: ${visits}`" letterSpacing="2" />
    <Button text="Visit" @tap="visit" />
  </StackLayout>
</template>
```

```
src/Profile.vue:7:18: error: Math.min is not supported yet [unsupported-expression]
src/Profile.vue:13:40: error: letterSpacing is not supported on Label yet [unknown-attribute]
```

One build reports every refusal of a component, and no file is written for it. An attribute Typewing does not know is refused like any other code. It is never dropped, because a view that silently loses its letter spacing is a different view.
