<script setup lang="ts">
import { withBase } from 'vitepress'
import { ref } from 'vue'
import compiler from '../../../../packages/compiler/package.json'
import { useMotion } from '../motion'

const npm = `https://www.npmjs.com/package/${compiler.name}`

const root = ref<HTMLElement>()

useMotion((motion) => {
  const all = <T extends HTMLElement>(selector: string) => [
    ...root.value!.querySelectorAll<T>(selector),
  ]
  motion.animate(
    all('h1 > span'),
    { y: [56, 0], opacity: [0, 1] },
    { duration: 900, ease: 'easeOut', stagger: 110 },
  )
  motion.animate(
    all('.hero-chip, .hero-lede, .hero-actions, .hero-command'),
    { y: [22, 0], opacity: [0, 1] },
    { duration: 700, ease: 'easeOut', delay: 320, stagger: 90 },
  )
  all('.hero-glow').forEach((glow, index) =>
    motion.animate(
      glow,
      { x: [0, index % 2 ? -46 : 52], y: [0, index % 2 ? 34 : -28], scale: [1, 1.14] },
      {
        duration: 7000 + index * 1600,
        ease: 'easeInOut',
        repeat: Infinity,
        repeatType: 'reverse',
      },
    ),
  )
  const actions = root.value!.querySelector<HTMLElement>('.hero-actions')!
  const primary = actions.querySelector<HTMLElement>('.primary')!
  const pull = motion.pointerFollow(actions, {
    range: { x: [-8, 8], y: [-5, 5] },
    spring: { stiffness: 190, damping: 17 },
  })
  motion.bind(primary, { x: pull.x, y: pull.y })
  all('.hero-actions a').forEach((link) =>
    motion.press(link, { scale: 0.95 }, { transition: 'snappy' }),
  )
})
</script>

<template>
  <section ref="root" class="hero">
    <span class="hero-glow green" aria-hidden="true"></span>
    <span class="hero-glow amber" aria-hidden="true"></span>
    <span class="hero-glow blue" aria-hidden="true"></span>
    <p class="hero-chip">
      <span class="chip-dot"></span>Experimental ·
      <a :href="npm">{{ compiler.version }} on npm</a>
    </p>
    <h1>
      <span>TypeScript in.</span>
      <span class="hero-accent">SwiftUI out.</span>
      <span>Nothing guessed.</span>
    </h1>
    <p class="hero-lede">
      Typewing reads a NativeScript-Vue component at build time and writes the SwiftUI view a
      developer would have written by hand. What it cannot translate faithfully it refuses, with the
      file and the line.
    </p>
    <div class="hero-actions">
      <a class="hero-button primary" :href="withBase('/guide/quick-start')">Quick start</a>
      <a class="hero-button" :href="withBase('/guide/example')">The example app</a>
    </div>
    <p class="hero-command">
      <span aria-hidden="true">$</span>
      <code>npm create @rafaelaugusto/typewing@latest</code>
    </p>
  </section>
</template>
