<script setup lang="ts">
import { ref, watch, watchEffect } from 'nativescript-vue'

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
  <StackLayout>
    <TextField v-model="form.name" hint="Name" />
    <TextField v-model="address.city" hint="City" />
    <Switch v-model="form.newsletter" />
    <Label :text="greeting" />
    <Label :text="`${edits} edits, ${address.notes.length} notes`" />
    <Label v-show="saved" text="Saved" />
    <Button text="Save" @tap="save" />
    <Button text="Clear" @tap="clear" />
  </StackLayout>
</template>
