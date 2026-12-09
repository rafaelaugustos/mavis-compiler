<script setup lang="ts">
import { computed, ref } from 'vue'
import TaskRow from './TaskRow.vue'
import type { Task } from './models'

const tasks = ref<Task[]>([
  { id: 1, title: 'Read src/App.vue', isDone: true },
  { id: 2, title: 'Change something in it', isDone: false },
  { id: 3, title: 'Build it again', isDone: false },
])
const nextId = ref(4)
const draft = ref('')

const left = computed(() => tasks.value.filter((task) => !task.isDone).length)
const canAdd = computed(() => draft.value.trim().length > 0)

function add() {
  if (!canAdd.value) return
  tasks.value.push({ id: nextId.value, title: draft.value.trim(), isDone: false })
  nextId.value += 1
  draft.value = ''
}

function clear() {
  tasks.value = tasks.value.filter((task) => !task.isDone)
}
</script>

<template>
  <Navigation>
    <Screen>
      <Toolbar title="__TITLE__">
        <Action v-if="left < tasks.length" text="Clear" placement="end" @click="clear" />
      </Toolbar>
      <Box>
        <Scroll>
          <Column class="list">
            <Text class="count">{{ left === 0 ? 'Nothing left to do' : `${left} to do` }}</Text>
            <TaskRow
              v-for="task in tasks"
              :key="task.id"
              :task="task"
              @toggle="task.isDone = !task.isDone"
            />
          </Column>
        </Scroll>
        <Glass columns="1fr auto" vertical-alignment="bottom" radius="26" class="composer">
          <Input col="0" v-model="draft" placeholder="Something to do" class="field" />
          <Button col="1" class="add" @click="add">Add</Button>
        </Glass>
      </Box>
    </Screen>
  </Navigation>
</template>

<style scoped>
.list {
  padding: 8 20 96 20;
}
.count {
  font-size: 13;
  color: #8e8e93;
  padding-bottom: 4;
}
.composer {
  margin: 0 16 12 16;
  padding: 4 18;
}
.field {
  padding: 10 0;
}
.add {
  font-size: 17;
  font-weight: 600;
  padding: 10 0 10 16;
}
</style>
