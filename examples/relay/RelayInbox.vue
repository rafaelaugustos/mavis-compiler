<script setup lang="ts">
import { ref } from 'vue'
import type { Chat, SearchState } from './models'
import RelayTab from './RelayTab.vue'
import ConversationRow from './ConversationRow.vue'
const props = defineProps<{
  title: string
  chats: Chat[]
  search: SearchState
  tab: string
  filter: string
  picker: boolean
  archived: boolean
  media: boolean
  menu: boolean
  showsList: boolean
  unread: number
}>()
const emit = defineEmits<{
  open: [chat: Chat]
  filter: [value: string]
  tab: [value: string]
  archive: []
  menu: []
  media: []
  contacts: []
  back: []
  featured: []
}>()
const filters = ref(['All', 'Unread', 'Favorites', 'Groups'])
function icon(tab: string): string {
  return tab === 'Updates'
    ? './assets/status.png'
    : tab === 'Calls'
      ? './assets/phone.png'
      : tab === 'Communities'
        ? './assets/people.png'
        : tab === 'Chats'
          ? './assets/chat.png'
          : './assets/rafa.jpg'
}
function open(chat: Chat) {
  emit('open', chat)
}
</script>
<template>
  <Box background-color="#0b0b0b">
    <Grid rows="auto,auto,*">
      <Column row="0" padding="4 16 0 16" spacing="10">
        <Grid height="46" columns="43,*,53,43">
          <Box col="0">
            <Pressable
              v-if="picker || archived || media"
              accessibility-label="Back"
              class="circle"
              @click="emit('back')"
            >
              <Box width="43" height="43">
                <Image src="./assets/back.png" width="22" height="22" />
              </Box>
            </Pressable>
            <Pressable
              v-else
              accessibility-label="More options"
              class="circle"
              @click="emit('menu')"
            >
              <Box width="43" height="43">
                <Image src="./assets/dots.png" width="22" height="22" />
              </Box>
            </Pressable>
          </Box>
          <Box col="1" />
          <Box col="2">
            <Pressable
              v-if="!picker && !archived && !media"
              accessibility-label="Chat media"
              class="circle"
              @click="emit('media')"
            >
              <Box width="43" height="43">
                <Image src="./assets/camera.png" width="22" height="22" />
              </Box>
            </Pressable>
          </Box>
          <Box col="3">
            <Pressable
              v-if="!picker && !archived && !media"
              accessibility-label="New chat"
              class="new"
              @click="emit('contacts')"
            >
              <Box width="43" height="43">
                <Image src="./assets/plus.png" width="26" height="26" />
              </Box>
            </Pressable>
          </Box>
        </Grid>
        <Row v-if="menu" spacing="16" background-color="#242424" padding="10">
          <Pressable accessibility-label="Show archived chats" @click="emit('archive')">
            <Text color="white" text="Archived" />
          </Pressable>
          <Pressable accessibility-label="About this demo" @click="emit('tab', 'You')">
            <Text color="white">About this demo</Text>
          </Pressable>
        </Row>
        <Text color="white" font-size="34" font-weight="700">{{ title }}</Text>
        <Grid v-if="showsList" columns="21,*,auto" class="search">
          <Box col="0"><Image src="./assets/search.png" height="19" width="19" /></Box>
          <Input
            col="1"
            v-model="search.text"
            :placeholder="picker ? 'Search contacts' : 'Search chats'"
            color="#efefef"
            margin-left="6"
            font-size="16"
          />
          <Box col="2">
            <Pressable
              v-if="search.text.length > 0"
              accessibility-label="Clear search"
              @click="props.search.text = ''"
            >
              <Image src="./assets/close.png" width="16" height="16" />
            </Pressable>
          </Box>
        </Grid>
        <Row v-if="tab === 'Chats' && !picker && !archived && !media" spacing="6" padding="3 0">
          <Pressable
            v-for="item in filters"
            :key="item"
            :accessibility-label="item"
            @click="emit('filter', item)"
          >
            <Box v-if="item === filter" class="pillEdgeSelected">
              <Box class="chosen">
                <Text class="selectedText">
                  {{ item }}{{ item === 'Unread' && unread > 99 ? ' 99+' : '' }}
                </Text>
              </Box>
            </Box>
            <Box v-else class="pillEdge">
              <Box class="pill">
                <Text class="filterText">
                  {{ item }}{{ item === 'Unread' && unread > 99 ? ' 99+' : '' }}
                </Text>
              </Box>
            </Box>
          </Pressable>
        </Row>
      </Column>
      <Column row="1">
        <Pressable
          v-if="
            showsList &&
            tab === 'Chats' &&
            !picker &&
            !archived &&
            filter === 'All' &&
            search.text === ''
          "
          accessibility-label="Archived"
          height="55"
          padding="0 16"
          @click="emit('archive')"
        >
          <Grid columns="54,*,auto" height="55">
            <Box col="0"><Image src="./assets/archive.png" width="21" height="21" /></Box>
            <Text
              col="1"
              vertical-alignment="center"
              margin-left="14"
              font-weight="600"
              font-size="16"
              color="#a0a0a0"
              text="Archived"
            />
            <Text col="2" vertical-alignment="center" font-size="13" color="#999999">6</Text>
          </Grid>
        </Pressable>
      </Column>
      <Box row="2">
        <List v-if="showsList && chats.length > 0">
          <ConversationRow
            v-for="chat in chats"
            :key="chat.id"
            :chat="chat"
            :picker="picker"
            @open="open"
          />
        </List>
        <Text
          v-else-if="showsList"
          vertical-alignment="top"
          padding="20"
          color="#a9a9a9"
          text="No chats found."
        />
        <Column
          v-else-if="media || tab === 'Updates'"
          vertical-alignment="top"
          padding="16"
          spacing="10"
        >
          <Text color="#aaaaaa">{{ media ? 'Photos from chats' : 'Recent updates' }}</Text>
          <Pressable accessibility-label="Open trail photo" @click="emit('featured')">
            <Box height="200" border-radius="18">
              <Image src="./assets/trail.jpg" fit="cover" />
              <Text
                color="white"
                font-weight="700"
                padding="12"
                background-color="#121212"
                vertical-alignment="bottom"
                text="Saturday Hike"
              />
            </Box>
          </Pressable>
        </Column>
        <Column v-else-if="tab === 'You'" vertical-alignment="top" padding="20" spacing="12">
          <Image
            src="./assets/rafa.jpg"
            width="76"
            height="76"
            border-radius="38"
            horizontal-alignment="left"
          />
          <Text font-size="22" color="white" font-weight="700">Riley</Text>
          <Text color="#a8a8a8">2,000 local chats · 10,000 messages per chat</Text>
        </Column>
        <Text v-else vertical-alignment="top" padding="20" color="#efefef">No recent calls</Text>
      </Box>
    </Grid>
    <Box
      v-if="!picker"
      vertical-alignment="bottom"
      margin="0 13 12 13"
      height="62"
      background-color="#424242"
      border-radius="32"
      padding="1"
    >
      <Grid columns="*,*,*,*,*" padding="3" background-color="#272727" border-radius="31">
        <RelayTab
          col="0"
          label="Updates"
          :selected="tab === 'Updates'"
          :icon="icon('Updates')"
          badge=""
          @select="emit('tab', 'Updates')"
        />
        <RelayTab
          col="1"
          label="Calls"
          :selected="tab === 'Calls'"
          :icon="icon('Calls')"
          badge=""
          @select="emit('tab', 'Calls')"
        />
        <RelayTab
          col="2"
          label="Communities"
          :selected="tab === 'Communities'"
          :icon="icon('Communities')"
          badge=""
          @select="emit('tab', 'Communities')"
        />
        <RelayTab
          col="3"
          label="Chats"
          :selected="tab === 'Chats'"
          :icon="icon('Chats')"
          :badge="unread > 99 ? '99+' : unread > 0 ? '' + unread : ''"
          @select="emit('tab', 'Chats')"
        />
        <RelayTab
          col="4"
          label="You"
          :selected="tab === 'You'"
          :icon="icon('You')"
          badge=""
          @select="emit('tab', 'You')"
        />
      </Grid>
    </Box>
  </Box>
</template>
<style scoped>
.circle {
  width: 43;
  height: 43;
  border-radius: 22;
  background-color: #252525;
}
.new {
  width: 43;
  height: 43;
  border-radius: 22;
  background-color: #21c362;
}
.search {
  height: 40;
  border-radius: 16;
  padding: 0 12;
  background-color: #222222;
}
.pillEdgeSelected {
  horizontal-align: left;
  height: 33;
  padding: 1;
  border-radius: 17;
  background-color: #28493c;
}
.pillEdge {
  horizontal-align: left;
  height: 33;
  padding: 1;
  border-radius: 17;
  background-color: #303030;
}
.chosen {
  horizontal-align: left;
  height: 31;
  border-radius: 17;
  padding: 0 11;
  background-color: #103429;
}
.pill {
  horizontal-align: left;
  height: 31;
  border-radius: 17;
  padding: 0 11;
  background-color: #181818;
}
.filterText {
  horizontal-align: center;
  vertical-align: center;
  font-size: 13;
  font-weight: 600;
  color: #aaa9a9;
}
.selectedText {
  horizontal-align: center;
  vertical-align: center;
  font-size: 13;
  font-weight: 600;
  color: #e1f9db;
}
</style>
