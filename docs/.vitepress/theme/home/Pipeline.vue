<script setup lang="ts">
import { withBase } from 'vitepress'
import { ref } from 'vue'
import { onceVisible, useMotion } from '../motion'

const root = ref<HTMLElement>()

const sources = [
  { name: 'NativeScript-Vue', state: 'now' },
  { name: 'React Native', state: 'planned' },
  { name: 'Flutter', state: 'planned' },
]
const targets = [
  { name: 'SwiftUI', state: 'now' },
  { name: 'Jetpack Compose', state: 'planned' },
]

const traits = ['plain data', 'a span on every node', 'versioned']

useMotion((motion) => {
  const stops = [...root.value!.querySelectorAll<HTMLElement>('.pipe-stop')]
  const wires = [...root.value!.querySelectorAll<SVGPathElement>('.pipe-wire path')]
  const drawn = wires.map((wire) => motion.drawPath(wire, { progress: 0 }))
  return onceVisible(root.value!.querySelector('.pipe')!, () => {
    motion.animate(
      stops,
      { scale: [0.86, 1], opacity: [0, 1] },
      { type: 'spring', bounce: 0.35, duration: 700, stagger: 260 },
    )
    drawn.forEach((wire, index) => wire.animate(1, { duration: 600, delay: 280 + index * 260 }))
    motion.animate(
      [...root.value!.querySelectorAll<HTMLElement>('.pipe-chip')],
      { y: [12, 0], opacity: [0, 1] },
      { duration: 420, ease: 'easeOut', delay: 900, stagger: 70 },
    )
  })
})
</script>

<template>
  <section ref="root" class="band pipeline" aria-labelledby="pipeline-title">
    <header class="band-head">
      <p class="band-kicker">How it works</p>
      <h2 id="pipeline-title">Sources and targets, kept apart.</h2>
      <p>
        A frontend reads the component and checks it with TypeScript. A backend writes the target's
        code. Between them is one representation, as plain data, so a new source or a new target is
        one package and not a rewrite.
      </p>
    </header>
    <div class="pipe">
      <div class="pipe-stop">
        <p class="pipe-name">Frontend</p>
        <p class="pipe-file">Counter.vue</p>
        <ul>
          <li v-for="source in sources" :key="source.name" class="pipe-chip" :class="source.state">
            {{ source.name }}<span>{{ source.state }}</span>
          </li>
        </ul>
      </div>
      <svg class="pipe-wire" viewBox="0 0 80 24" aria-hidden="true">
        <path d="M2 12H72L64 5L72 12L64 19" />
      </svg>
      <div class="pipe-stop middle">
        <p class="pipe-name">Representation</p>
        <p class="pipe-file">models, state, functions, a view tree</p>
        <ul>
          <li v-for="trait in traits" :key="trait" class="pipe-chip plain">{{ trait }}</li>
        </ul>
      </div>
      <svg class="pipe-wire" viewBox="0 0 80 24" aria-hidden="true">
        <path d="M2 12H72L64 5L72 12L64 19" />
      </svg>
      <div class="pipe-stop">
        <p class="pipe-name">Backend</p>
        <p class="pipe-file">Counter.swift</p>
        <ul>
          <li v-for="target in targets" :key="target.name" class="pipe-chip" :class="target.state">
            {{ target.name }}<span>{{ target.state }}</span>
          </li>
        </ul>
      </div>
    </div>
    <div class="closing">
      <a class="hero-button primary" :href="withBase('/guide/')">Read the guide</a>
      <a class="hero-button" :href="withBase('/guide/status')">What compiles today</a>
    </div>
  </section>
</template>
