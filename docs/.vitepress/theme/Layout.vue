<script setup lang="ts">
import { useRoute } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import DocMotion from './DocMotion.vue'
import { useMotion } from './motion'
import OrbitSignature from './OrbitSignature.vue'

const route = useRoute()

useMotion((motion) => {
  const marks = [...document.querySelectorAll<HTMLElement>('.VPSidebar .nav-status')]
  if (marks.length === 0) return
  motion.animate(
    marks,
    { scale: [0.5, 1], opacity: [0, 1] },
    { type: 'spring', bounce: 0.45, duration: 600, delay: 250, stagger: 55 },
  )
})
</script>

<template>
  <DefaultTheme.Layout>
    <template #doc-before><DocMotion :key="route.path" /></template>
    <template #layout-bottom><OrbitSignature /></template>
  </DefaultTheme.Layout>
</template>
