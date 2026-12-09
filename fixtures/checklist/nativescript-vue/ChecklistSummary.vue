<script setup lang="ts">
import { computed, ref, watch } from 'nativescript-vue'

interface Props {
  title: string
  titles: string[]
  left: number
  total: number
  renames: number
}

const props = defineProps<Props>()
const emit = defineEmits<{ clear: [] }>()

const changes = ref(0)

const isDone = computed(() => props.total > 0 && props.left === 0)
const longest = computed(() => props.titles.filter((title) => title.length > 7).length)

watch(
  () => props.left,
  () => {
    changes.value++
  },
)
</script>

<template>
  <StackLayout>
    <Label :text="`${title}: ${left} of ${total} left`" />
    <Label :text="`${longest} long, ${renames} renamed, ${changes} changes`" />
    <Label v-if="isDone" text="All packed" />
    <Button v-show="total > 0" text="Clear" @tap="emit('clear')" />
  </StackLayout>
</template>
