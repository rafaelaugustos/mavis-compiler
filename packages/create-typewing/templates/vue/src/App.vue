<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'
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
  <Frame>
    <Page>
      <ActionBar title="__TITLE__">
        <ActionItem v-if="left < tasks.length" text="Clear" ios.position="right" @tap="clear" />
      </ActionBar>
      <GridLayout>
        <ScrollView>
          <StackLayout class="list">
            <Label :text="left === 0 ? 'Nothing left to do' : `${left} to do`" class="count" />
            <TaskRow
              v-for="task in tasks"
              :key="task.id"
              :task="task"
              @toggle="task.isDone = !task.isDone"
            />
          </StackLayout>
        </ScrollView>
        <GlassView columns="*, auto" verticalAlignment="bottom" glassRadius="26" class="composer">
          <TextField col="0" v-model="draft" hint="Something to do" class="field" />
          <Button col="1" text="Add" class="add" @tap="add" />
        </GlassView>
      </GridLayout>
    </Page>
  </Frame>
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
