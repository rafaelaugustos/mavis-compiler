<script setup lang="ts">
import { ref } from 'vue'

const entries = ref(['Morning run', 'Called the bank'])
const draft = ref('')
const isOpen = ref(true)

function add() {
  const written = draft.value.trim()
  if (written.length === 0) return
  entries.value.push(written)
  draft.value = ''
}
</script>

<template>
  <Navigation>
    <Screen class="page">
      <Toolbar title="Journal" largeTitle="true">
        <Action action="close" placement="start" text="Close" @click="isOpen = false" />
        <Action
          v-if="entries.length > 0"
          text="Clear"
          placement="end"
          @click="entries = []"
        />
        <Action icon="edit" placement="end" text="Write" @click="add" />
      </Toolbar>
      <Grid>
        <Scroll>
          <Stack class="list">
            <Text v-if="!isOpen" text="Closed for today" class="note" />
            <Grid v-for="entry in entries" columns="auto 1fr" class="entry">
              <Icon col="0" name="bookmark" class="mark" />
              <Text col="1" :text="entry" textWrap="true" />
            </Grid>
          </Stack>
        </Scroll>
        <GlassGroup columns="1fr auto" verticalAlignment="bottom" class="composer">
          <Glass col="0" class="field">
            <Input v-model="draft" placeholder="What happened?" />
          </Glass>
          <Glass col="1" tint="#007aff" interactive="true" class="send">
            <Button text="Add" class="add" @click="add" />
          </Glass>
        </GlassGroup>
      </Grid>
    </Screen>
  </Navigation>
</template>

<style scoped>
.page {
  background-color: #f2f2f7;
}
.list {
  padding: 16 16 96 16;
}
.note {
  color: rgba(60, 60, 67, 0.6);
  margin-bottom: 12;
}
.entry {
  background-color: white;
  border-radius: 14;
  padding: 14 16;
  margin-bottom: 10;
}
.mark {
  width: 18;
  height: 18;
  margin-right: 12;
  tint-color: #ff9500;
}
.composer {
  margin: 0 16 12 16;
}
.field {
  padding: 12 18;
}
.send {
  margin-left: 8;
  padding: 12 20;
}
.add {
  color: white;
  font-weight: 600;
}
</style>
