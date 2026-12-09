<script setup lang="ts">
defineProps<{ label: string; selected: boolean; icon: string; badge: string }>()
const emit = defineEmits<{ select: [] }>()
</script>
<template>
  <Pressable :accessibility-label="'Tab ' + label" @click="emit('select')">
    <Box height="54">
      <Box v-if="selected" border-radius="27" background-color="#131313" />
      <Column vertical-alignment="center" spacing="2">
        <Image
          :src="icon"
          :assets="[
            './assets/status.png',
            './assets/phone.png',
            './assets/people.png',
            './assets/chat.png',
            './assets/rafa.jpg',
          ]"
          width="23"
          height="23"
          border-radius="12"
          horizontal-alignment="center"
        />
        <Text
          horizontal-alignment="center"
          text-alignment="center"
          font-size="10"
          font-weight="600"
          color="#f4f4f4"
        >
          {{ label }}
        </Text>
      </Column>
      <Text
        v-if="badge.length > 0"
        horizontal-alignment="right"
        vertical-alignment="top"
        padding="0 4"
        font-size="10"
        font-weight="700"
        background-color="#21c362"
        border-radius="9"
        color="#06180d"
      >
        {{ badge }}
      </Text>
    </Box>
  </Pressable>
</template>
