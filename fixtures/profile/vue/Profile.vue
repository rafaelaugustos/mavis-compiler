<script setup lang="ts">
import { ref, watch, watchEffect } from 'vue'

type Address = { city: string; notes: string[] }

const form = ref({ name: '', newsletter: false })
const address = ref<Address>({ city: '', notes: [] })
const greeting = ref('')
const edits = ref(0)
const saved = ref(false)

watchEffect(() => {
  greeting.value = form.value.newsletter ? `${form.value.name}, subscribed` : form.value.name
})

watch([() => form.value.name, () => address.value.city], ([name, city]) => {
  saved.value = false
  edits.value++
  address.value.notes.push(`${name} in ${city}`)
})

function save() {
  saved.value = true
}

function clear() {
  form.value = { name: '', newsletter: false }
  address.value.city = ''
}
</script>

<template>
  <Stack>
    <Input v-model="form.name" placeholder="Name" />
    <Input v-model="address.city" placeholder="City" />
    <Toggle v-model="form.newsletter" />
    <Text :text="greeting" />
    <Text :text="`${edits} edits, ${address.notes.length} notes`" />
    <Text v-show="saved" text="Saved" />
    <Button text="Save" @click="save" />
    <Button text="Clear" @click="clear" />
  </Stack>
</template>
