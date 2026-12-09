<script setup lang="ts">
import type { HistoryRow } from './models'
defineProps<{ message: HistoryRow; group: boolean }>()
</script>
<template>
  <Box v-if="message.day" height="36">
    <Text class="day">{{ message.body }}</Text>
  </Box>
  <Column v-else padding="3 13">
    <Column v-if="message.mine" class="mine" horizontal-alignment="right" spacing="3">
      <Image v-if="message.photo" src="./assets/trail.jpg" fit="cover" class="photo" />
      <Text text-wrap="true" class="body">{{ message.body }}</Text>
      <Row horizontal-alignment="right" spacing="4">
        <Text class="time">{{ message.time }}</Text>
        <Image src="./assets/checks.png" width="14" height="14" />
      </Row>
    </Column>
    <Column v-else class="incoming" horizontal-alignment="left" spacing="3">
      <Text v-if="group && message.author === 'Bea'" class="bea">{{ message.author }}</Text>
      <Text v-else-if="group" class="author">{{ message.author }}</Text>
      <Image v-if="message.photo" src="./assets/trail.jpg" fit="cover" class="photo" />
      <Text text-wrap="true" class="body">{{ message.body }}</Text>
      <Text class="time" horizontal-alignment="right">{{ message.time }}</Text>
    </Column>
  </Column>
</template>
<style scoped>
.day {
  horizontal-align: center;
  vertical-align: center;
  background-color: #232c28;
  color: #c1d2c5;
  border-radius: 10;
  font-size: 12;
  font-weight: 600;
  padding: 3 10;
}
.mine {
  max-width: 83%;
  background-color: #124c3a;
  border-radius: 13;
  padding: 7 11;
}
.incoming {
  max-width: 83%;
  background-color: #242a27;
  border-radius: 13;
  padding: 7 11;
}
.body {
  color: #f3f5f3;
  font-size: 16;
}
.bea {
  color: #efa65f;
  font-weight: 700;
  font-size: 12;
}
.author {
  color: #79d6bc;
  font-weight: 700;
  font-size: 12;
}
.photo {
  width: 205;
  height: 103;
  border-radius: 8;
}
.time {
  color: #acbdb3;
  font-size: 10;
}
</style>
