<script setup lang="ts">
import { withBase } from 'vitepress'
import { ref } from 'vue'
import { onceVisible, useMotion } from '../motion'

const terminal = ref<HTMLElement>()

useMotion((motion) =>
  onceVisible(terminal.value!, () => {
    const lines = [...terminal.value!.querySelectorAll<HTMLElement>('.refusal-line')]
    lines.forEach((line, index) =>
      motion.animateText(line, {
        by: 'letter',
        duration: 240,
        stagger: 9,
        delay: 150 + index * 900,
      }),
    )
    motion.animate(
      [...document.querySelectorAll<HTMLElement>('.refusal-source mark')],
      { scale: [1, 1.08, 1] },
      { duration: 520, ease: 'easeInOut', delay: 200, stagger: 900 },
    )
  }),
)
</script>

<template>
  <section class="band refusal" aria-labelledby="refusal-title">
    <header class="band-head">
      <p class="band-kicker">Refusals instead of guesses</p>
      <h2 id="refusal-title">It stops where it is not sure.</h2>
      <p>
        Mavis Compiler translates a subset, and today that subset is small. Code outside it stops
        the build at its line, and an attribute it does not know is never dropped: a view that
        silently loses its letter spacing is a different view.
      </p>
      <a class="band-link" :href="withBase('/guide/refusals')">How a refusal reads</a>
    </header>
    <div class="refusal-board">
      <pre
        class="refusal-source"
      ><code><span class="gutter">7</span>  visits.value = <mark>Math.min</mark>(visits.value + 1, 99)
<span class="gutter">13</span> &lt;Text :text="`Visits: ${visits}`" <mark>letterSpacing="2"</mark> /&gt;</code></pre>
      <div
        ref="terminal"
        class="refusal-terminal"
        role="img"
        aria-label="The two refusals that the build reports"
      >
        <p class="refusal-line">
          src/Profile.vue:7:18: error: Math.min is not supported yet [unsupported-expression]
        </p>
        <p class="refusal-line">
          src/Profile.vue:13:39: error: letterSpacing is not supported on Text yet
          [unknown-attribute]
        </p>
      </div>
    </div>
  </section>
</template>
