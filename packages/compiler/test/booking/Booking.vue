<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import Counter from './Counter.vue'
import NameField from './NameField.vue'
import Summary from './Summary.vue'

const stay = reactive({ guest: 'Ana', guests: 2, breakfast: true })
const nights = ref(1)
const total = computed(() => stay.guests * nights.value)

function reset() {
  stay.guests = 1
  stay.guest = ''
  nights.value = 1
}
</script>

<template>
  <Column spacing="12">
    <NameField v-model:name="stay.guest" />
    <Counter v-model="stay.guests" label="Guests" />
    <Counter v-model="nights" :step="7" />
    <Row spacing="8">
      <Text text="Breakfast" />
      <Toggle v-model="stay.breakfast" />
    </Row>
    <Summary :count="total" :rate="stay.breakfast ? 1.5 : 1" />
    <Summary :count="nights" title="Nights" />
    <Button text="Reset" @click="reset" />
  </Column>
</template>
