<script setup lang="ts">
import { ref } from 'nativescript-vue'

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
  <Frame>
    <Page class="page">
      <ActionBar title="Journal" iosLargeTitle="true">
        <ActionItem ios.systemIcon="24" ios.position="left" text="Close" @tap="isOpen = false" />
        <ActionItem
          v-if="entries.length > 0"
          text="Clear"
          ios.position="right"
          @tap="entries = []"
        />
        <ActionItem icon="sys://square.and.pencil" ios.position="right" text="Write" @tap="add" />
      </ActionBar>
      <GridLayout>
        <ScrollView>
          <StackLayout class="list">
            <Label v-if="!isOpen" text="Closed for today" class="note" />
            <GridLayout v-for="entry in entries" columns="auto, *" class="entry">
              <Image col="0" src="sys://bookmark.fill" class="mark" />
              <Label col="1" :text="entry" textWrap="true" />
            </GridLayout>
          </StackLayout>
        </ScrollView>
        <GlassContainer columns="*, auto" verticalAlignment="bottom" class="composer">
          <GlassView col="0" class="field">
            <TextField v-model="draft" hint="What happened?" />
          </GlassView>
          <GlassView col="1" glassTint="#007aff" glassInteractive="true" class="send">
            <Button text="Add" class="add" @tap="add" />
          </GlassView>
        </GlassContainer>
      </GridLayout>
    </Page>
  </Frame>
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
