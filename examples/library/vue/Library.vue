<script setup lang="ts">
import { computed, ref } from 'vue'

const tab = ref('books')
const books = ref([
  'Dune',
  'Foundation',
  'Frankenstein',
  'Emma',
  'Dracula',
  'Kindred',
  'Persuasion',
  'Jane Eyre',
  'Rebecca',
  'Heidi',
  'The Hobbit',
  'Middlemarch',
  'Treasure Island',
  'White Fang',
  'Little Women',
  'Don Quixote',
  'The Time Machine',
  'Moby Dick',
  'Oliver Twist',
  'Black Beauty',
])
const path = ref<string[]>([])
const journal = ref<string[]>([])
const query = ref('')
const results = computed(() =>
  books.value.filter((book) => book.toLowerCase().includes(query.value.trim().toLowerCase())),
)
const draft = ref('')
const saved = ref('')
const unchanged = computed(() => draft.value.trim().length === 0 || draft.value === saved.value)
const due = ref('2028-02-29')
const cover = ref(
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOQLLUHAAF4AM4UoRlHAAAAAElFTkSuQmCC',
)
function save() {
  saved.value = draft.value
}
</script>

<template>
  <Tabs v-model="tab">
    <Tab id="books" title="Books" icon="bookmark">
      <Navigation v-model="path">
        <Screen>
          <Toolbar title="Library" />
          <Search v-model="query" placeholder="Search books" />
          <List>
            <Button v-for="book in results" :key="book" :text="book" @click="path.push(book)" />
          </List>
        </Screen>
        <Screen v-for="book in path" :key="book">
          <Toolbar :title="book" />
          <Column>
            <Image src="../assets/cover.png" alt="Book cover" width="96" height="96" />
            <Text>{{ book }}</Text>
          </Column>
        </Screen>
      </Navigation>
    </Tab>
    <Tab id="journal" title="Journal" icon="edit">
      <Navigation v-model="journal">
        <Screen>
          <Toolbar title="Reading journal" />
          <Column>
            <Text>{{ saved }}</Text>
            <Button text="Edit note" @click="journal.push('Note')" />
          </Column>
        </Screen>
        <Screen v-for="page in journal" :key="page">
          <Toolbar :title="page"
            ><Action text="Save note" :disabled="unchanged" @click="save"
          /></Toolbar>
          <Column>
            <TextArea v-model="draft" placeholder="Reading notes" />
            <DatePicker v-model="due" label="Due date" />
            <Button text="Save" :disabled="unchanged" @click="save" />
            <Image :src="cover" alt="Cover preview" fit="cover" width="32" height="32" />
          </Column>
        </Screen>
      </Navigation>
    </Tab>
  </Tabs>
</template>
