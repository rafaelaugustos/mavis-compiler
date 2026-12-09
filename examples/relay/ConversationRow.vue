<script setup lang="ts">
import type { Chat } from './models'
const props = defineProps<{ chat: Chat; picker: boolean }>()
const emit = defineEmits<{ open: [chat: Chat] }>()
</script>
<template>
  <Pressable
    :accessibility-label="chat.name"
    height="74"
    padding="0 16"
    @click="emit('open', props.chat)"
  >
    <Grid columns="54,*">
      <Box col="0">
        <Image
          :src="chat.avatar"
          :assets="[
            './assets/trail.jpg',
            './assets/livia.jpg',
            './assets/caio.jpg',
            './assets/cafe.jpg',
            './assets/bia.jpg',
            './assets/mae.jpg',
            './assets/pedal.jpg',
            './assets/mari.jpg',
            './assets/andre.jpg',
            './assets/julia.jpg',
            './assets/lu.jpg',
            './assets/rafa.jpg',
          ]"
          width="54"
          height="54"
          border-radius="27"
          fit="cover"
        />
      </Box>
      <Box col="1" margin-left="13" height="74">
        <Column vertical-alignment="center" spacing="4">
          <Grid columns="*,auto">
            <Text col="0" font-size="17" font-weight="600" color="#f4f4f4">{{ chat.name }}</Text>
            <Box col="1">
              <Text v-if="!picker && chat.unread > 0" font-size="12" color="#27c967">
                {{ chat.time }}
              </Text>
              <Text v-else-if="!picker" font-size="12" color="#939393">{{ chat.time }}</Text>
            </Box>
          </Grid>
          <Grid columns="*,auto,auto">
            <Text col="0" font-size="14" color="#969696">
              {{ picker ? (chat.group ? 'Group' : 'Contact') : chat.preview }}
            </Text>
            <Box col="1">
              <Image
                v-if="!picker && chat.favorite"
                src="./assets/pin.png"
                width="13"
                height="13"
                margin-left="6"
              />
            </Box>
            <Box col="2">
              <Box
                v-if="!picker && chat.unread > 0"
                width="21"
                height="21"
                margin-left="6"
                border-radius="11"
                background-color="#21c263"
              >
                <Text
                  horizontal-alignment="center"
                  color="#05140c"
                  font-size="11"
                  font-weight="700"
                >
                  {{ chat.unread }}
                </Text>
              </Box>
            </Box>
          </Grid>
        </Column>
        <Box height="0.6" vertical-alignment="bottom" background-color="#242424" />
      </Box>
    </Grid>
  </Pressable>
</template>
