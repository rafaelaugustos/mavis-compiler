<script setup lang="ts">
import { ref } from 'vue'
import Kennel from './parts/Kennel.vue'
import type { Owner, Pet } from './parts/kinds'
import { LIMIT } from './parts/kinds'
import type { Pet as Other } from './parts/more/kinds'

interface Stray {
  name: string
  owner: Owner
}

const pet = ref<Pet>({ name: 'Rex', owner: { name: 'Ana' } })
const other = ref<Other>({ name: 'Tom' })
const stray = ref<Stray>({ name: 'Bob', owner: { name: 'None' } })
const limit = ref(LIMIT)
</script>

<template>
  <StackLayout>
    <Kennel :pet="pet" />
    <Kennel :pet="stray" />
    <Label :text="other.name" />
  </StackLayout>
</template>
