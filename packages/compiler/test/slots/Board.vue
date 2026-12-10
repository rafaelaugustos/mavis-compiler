<script setup lang="ts">
import { computed, ref } from 'vue'
import Card from './Card.vue'
import Panel from './Panel.vue'

interface Task {
  id: number
  title: string
  done: boolean
}

const tasks = ref<Task[]>([
  { id: 1, title: 'Pack', done: false },
  { id: 2, title: 'Fly', done: true },
])
const remaining = computed(() => tasks.value.filter((task) => !task.done).length)

function clear() {
  tasks.value = tasks.value.filter((task) => !task.done)
}
</script>

<template>
  <Column spacing="12">
    <Panel title="Tasks">
      <Row v-for="task in tasks" :key="task.id" spacing="8">
        <Toggle v-model="task.done" />
        <Text :text="task.title" />
      </Row>
      <template #footer>
        <Button text="Clear done" @click="clear()" />
        <Text :text="`${remaining} left`" />
      </template>
    </Panel>
    <Panel title="Notes">
      <Text text="Nothing yet" />
      <template #footer></template>
    </Panel>
    <Card heading="Later">
      <Text text="Read the guide" horizontalAlignment="end" />
    </Card>
  </Column>
</template>
