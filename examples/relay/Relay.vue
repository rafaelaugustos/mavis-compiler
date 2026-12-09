<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Chat, HistoryRow, Reply, SearchState } from './models'
import RelayInbox from './RelayInbox.vue'
import MessageBubble from './MessageBubble.vue'

const emit = defineEmits<{ measure: [] }>()
const path = ref<string[]>([])
const chats = ref<Chat[]>([])
const history = ref<HistoryRow[]>([])
const replies = ref<Reply[]>([])
const current = ref<Chat>({
  id: -1,
  name: '',
  preview: '',
  time: '',
  minute: 0,
  avatar: './assets/trail.jpg',
  unread: 0,
  group: false,
  favorite: false,
  archived: false,
  draft: '',
  lastBody: '',
  yesterday: false,
})
const selected = ref(-1)
const name = ref('')
const avatar = ref('./assets/trail.jpg')
const group = ref(false)
const draft = ref('')
const focused = ref(false)
const search = ref<SearchState>({ text: '' })
const tab = ref('Chats')
const filter = ref('All')
const archived = ref(false)
const media = ref(false)
const menu = ref(false)
const panel = ref(false)
const jumpKey = ref('')
const jumpRevision = ref(0)
const count = ref(10000)
const picker = computed(() => path.value.includes('Contacts'))
const unread = computed(() => chats.value.filter((c) => !c.archived && c.unread > 0).length)
const filtered = computed(() =>
  chats.value.filter(
    (c) =>
      (picker.value || c.archived === archived.value) &&
      (picker.value || (tab.value !== 'Communities' && filter.value !== 'Groups') || c.group) &&
      (picker.value || filter.value !== 'Unread' || c.unread > 0) &&
      (picker.value || filter.value !== 'Favorites' || c.favorite) &&
      c.name.toLowerCase().includes(search.value.text.trim().toLowerCase()),
  ),
)
const title = computed(() =>
  picker.value ? 'New chat' : media.value ? 'Media' : archived.value ? 'Archived' : tab.value,
)
const showsList = computed(
  () => !media.value && (picker.value || tab.value === 'Chats' || tab.value === 'Communities'),
)

function makeInbox(): Chat[] {
  const rows: Chat[] = []
  const names = [
    'Saturday Hike',
    'Maya Brooks',
    'Leo Parker',
    'Sunday Coffee',
    'Bea Carter',
    'Mom',
    'Weekend Riders',
    'Marina Lee',
    'Andre Reed',
    'Julia Miller',
    'Lou Evans',
    'Riley Stone',
  ]
  const previews = [
    'Bea: See you Saturday! 🌿',
    'The light in that photo is so good!',
    'I picked out a few records to bring.',
    'Dani: I’ll bring the cinnamon rolls.',
    'I’ll send you the address in a bit.',
    'Come by for coffee. ☕',
    'Riley: Meet at the square at seven!',
    'Love the idea for the poster.',
    'The playlist is ready.',
    'Look who joined me for a walk 🐾',
    'Sounds good. See you there.',
    'This one turned out great!',
  ]
  const times = [
    '09:42',
    '09:38',
    '09:21',
    '09:04',
    '08:56',
    '08:32',
    '08:10',
    'Yesterday',
    'Yesterday',
    'Yesterday',
    'Yesterday',
    'Yesterday',
  ]
  const minutes = [582, 578, 561, 544, 536, 512, 490, 1125, 1125, 1125, 1125, 1125]
  const unreads = [3, 2, 0, 4, 1, 0, 0, 0, 0, 0, 0, 0]
  const photos = [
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
  ]
  const clubs = ['Cycling Club', 'Coffee Club', 'Park Friends', 'Sunday Crew']
  const lastBodies = [
    'See you Saturday! 🌿',
    'The light in that photo is so good!',
    'I picked out a few records to bring.',
    'I’ll bring the cinnamon rolls.',
    'I’ll send you the address in a bit.',
    'Come by for coffee. ☕',
    'Meet at the square at seven!',
    'Love the idea for the poster.',
    'The playlist is ready.',
    'Look who joined me for a walk 🐾',
    'Sounds good. See you there.',
    'This one turned out great!',
  ]
  const first = [
    'Alex',
    'Amy',
    'Avery',
    'Blake',
    'Cameron',
    'Casey',
    'Charlie',
    'Chloe',
    'Daisy',
    'Daniel',
    'Drew',
    'Eden',
    'Elliot',
    'Emma',
    'Finn',
    'Harper',
    'Hayden',
    'Ivy',
    'Jack',
    'Jamie',
    'Jesse',
    'Jordan',
    'Kit',
    'Logan',
    'Maya',
    'Morgan',
    'Noah',
    'Quinn',
    'Robin',
    'Sam',
    'Taylor',
    'Zoe',
  ]
  const last = [
    'Adams',
    'Bell',
    'Brown',
    'Campbell',
    'Carter',
    'Cole',
    'Davis',
    'Evans',
    'Ford',
    'Gray',
    'Green',
    'Hayes',
    'Hill',
    'King',
    'Lane',
    'Lee',
    'Miller',
    'Moore',
    'Page',
    'Parker',
    'Price',
    'Reed',
    'Shaw',
    'West',
  ]
  for (let i = 0; i < inboxSize.value; i++) {
    const base = i % 12
    const extra = i - 12
    const group = i < 12 ? i === 0 || i === 3 || i === 6 : i % 11 === 0
    let name = names[base] ?? ''
    if (i >= 12) {
      name = group
        ? (clubs[i % 4] ?? '') + ' · ' + i
        : (first[extra % first.length] ?? '') +
          ' ' +
          (last[Math.floor(extra / first.length) % last.length] ?? '')
      if (!group && extra >= first.length * last.length) {
        name +=
          ' ' +
          (last[(extra + Math.floor(extra / (first.length * last.length))) % last.length] ?? '')
      }
    }
    rows.push({
      id: i,
      name,
      preview: previews[base] ?? '',
      time: i < 12 ? (times[i] ?? 'Yesterday') : 'Yesterday',
      minute: i < 12 ? (minutes[i] ?? 1125) : 1125,
      avatar: photos[base] ?? './assets/trail.jpg',
      unread: i < 12 ? (unreads[i] ?? 0) : i % 7 === 0 ? 1 + (i % 5) : 0,
      lastBody: lastBodies[base] ?? '',
      yesterday: i >= 7,
      group,
      favorite: i < 12 ? i === 0 || i === 1 || i === 3 : i % 89 === 0,
      archived: i >= 12 && i < 18,
      draft: '',
    })
  }
  return rows
}

// The inbox is populated once. History construction begins only when a conversation opens.
const inboxSize = ref(2000)
watch(
  inboxSize,
  () => {
    chats.value = makeInbox()
  },
  { immediate: true },
)

function messageCount(value: number): string {
  let tail = ''
  let upper = value
  for (let n = value; n >= 1000; n = Math.floor(n / 1000)) {
    const digits = n % 1000
    tail = ',' + (digits < 10 ? '00' : digits < 100 ? '0' : '') + digits + tail
    upper = Math.floor(n / 1000)
  }
  return upper + tail
}

function two(n: number): string {
  return n < 10 ? '0' + n : '' + n
}
function clock(minute: number): string {
  return two(Math.floor(minute / 60) % 24) + ':' + two(minute % 60)
}
function dayLabel(ago: number, year: number, month: number, day: number): string {
  if (ago === 0) return 'Today'
  if (ago === 1) return 'Yesterday'
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  let y = year
  let m = month
  let d = day
  for (let n = 0; n < ago; n++) {
    d--
    if (d === 0) {
      m--
      if (m < 0) {
        m = 11
        y--
      }
      const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)
      const sizes = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
      d = sizes[m] ?? 30
    }
  }
  return (months[m] ?? '') + ' ' + d
}
function makeHistory(chat: Chat): HistoryRow[] {
  const rows: HistoryRow[] = []
  const scenes = [
    'the ridge trail',
    'the lake loop',
    'the lookout trail',
    'the waterfall stop',
    'the valley walk',
    'the summit climb',
    'the forest path',
  ]
  const upper = [
    'The ridge trail',
    'The lake loop',
    'The lookout trail',
    'The waterfall stop',
    'The valley walk',
    'The summit climb',
    'The forest path',
  ]
  const casual = [
    'How did it go?',
    'Just got home.',
    'I’ll tell you all about it later.',
    'How about this weekend?',
    'I’ll bring something!',
    'Sounds good. It’s a plan.',
    'I have a great photo to show you.',
    'It was good seeing you yesterday!',
  ]
  const lastLines = [
    'Did anyone check Saturday’s forecast?',
    'Sunny morning! We can hike up to the lookout.',
    'Shall we go early? The light up there is amazing.',
    'Here’s the trail from last time.',
    'What a view! Meet at the square at 7?',
    'See you Saturday! 🌿',
  ]
  const lastAuthors = ['Maya', 'Leo', 'You', 'Maya', 'You', 'Bea']
  const authors = ['Maya', 'Leo', 'You', 'Bea']
  const year = new Date().getFullYear()
  const month = new Date().getMonth()
  const day = new Date().getDate()
  const yesterday = chat.yesterday
  for (let i = 0; i < 10000; i++) {
    const recent = i - 9994
    if (i === 0 || recent === 0 || (recent < 0 && -recent % 80 === 0)) {
      const ago = (yesterday ? 1 : 0) + (recent >= 0 ? 0 : Math.ceil(-recent / 80))
      rows.push({
        key: 'day-' + ago,
        day: true,
        body: dayLabel(ago, year, month, day),
        author: '',
        mine: false,
        photo: false,
        time: '',
      })
    }
    const cycle = i % 8
    const scene = Math.floor(i / 8) % 7
    let body = casual[cycle] ?? ''
    let author = i % 4 === 2 ? 'You' : chat.group ? (authors[i % 4] ?? '') : chat.name
    if (chat.id === 0) {
      if (recent >= 0) {
        body = lastLines[recent] ?? ''
        author = lastAuthors[recent] ?? ''
      } else if (cycle === 0) body = 'I saved the map for ' + (scenes[scene] ?? '') + '.'
      else if (cycle === 1) body = 'Nice! Let’s get an early start.'
      else if (cycle === 2) body = 'I’ll bring water and fruit to share.'
      else if (cycle === 3) body = 'Does anyone have a picture from ' + (scenes[scene] ?? '') + '?'
      else if (cycle === 4) body = 'I do. I’ll send it when I get home.'
      else if (cycle === 5) body = 'I’m at the bakery. Anyone want a sandwich?'
      else if (cycle === 6) body = 'Cheese for me, thanks!'
      else body = 'What a day! ' + (upper[scene] ?? '') + ' looks even better in the sunshine.'
    } else if (i === 9999) body = chat.lastBody
    const minute =
      recent >= 0 ? chat.minute - (9999 - i) * 3 : 420 + (((recent % 80) + 80) % 80) * 8
    rows.push({
      key: 'm-' + i,
      day: false,
      body,
      author,
      mine: author === 'You',
      photo: chat.id === 0 && (i === 9997 || i % 31 === 9),
      time: clock(minute),
    })
  }
  return rows
}
function switchTab(value: string) {
  tab.value = value
  search.value.text = ''
  filter.value = 'All'
  archived.value = false
  menu.value = false
  media.value = false
}
function archive() {
  switchTab('Chats')
  archived.value = true
}
function contacts() {
  switchTab('Chats')
  path.value.push('Contacts')
}
function open(chat: Chat) {
  focused.value = false
  current.value = chat
  selected.value = chat.id
  name.value = chat.name
  avatar.value = chat.avatar
  group.value = chat.group
  panel.value = false
  jumpKey.value = ''
  jumpRevision.value = 0
  draft.value = chat.draft
  const sent = replies.value.filter((r) => r.chatId === chat.id).map((r) => r.message)
  const base = makeHistory(chat)
  if (chat.yesterday && sent.length > 0)
    base.push({
      key: 'day-0',
      day: true,
      body: 'Today',
      author: '',
      mine: false,
      photo: false,
      time: '',
    })
  history.value = [...base, ...sent]
  count.value = 10000 + sent.length
  chat.unread = 0
  if (picker.value) path.value.splice(path.value.length - 1, 1)
  path.value.push('Thread')
}
function openFeatured() {
  open(chats.value[chats.value.findIndex((c) => c.id === 0)] ?? current.value)
}
watch(draft, (value) => {
  current.value.draft = value
})
function back() {
  path.value.splice(path.value.length - 1, 1)
  focused.value = false
}
function togglePanel() {
  focused.value = false
  panel.value = !panel.value
}
function seek(first: boolean) {
  jumpKey.value = first
    ? (
        history.value[0] ?? {
          key: '',
          day: true,
          body: '',
          author: '',
          mine: false,
          photo: false,
          time: '',
        }
      ).key
    : count.value === 10000
      ? 'm-9999'
      : 'sent-' + (count.value - 1)
  jumpRevision.value++
}
function send() {
  const body = draft.value.trim()
  if (body === '') return
  const time = clock(new Date().getHours() * 60 + new Date().getMinutes())
  const message: HistoryRow = {
    key: 'sent-' + count.value,
    day: false,
    body,
    author: 'You',
    mine: true,
    photo: false,
    time,
  }
  if (current.value.yesterday && count.value === 10000)
    history.value.push({
      key: 'day-0',
      day: true,
      body: 'Today',
      author: '',
      mine: false,
      photo: false,
      time: '',
    })
  history.value.push(message)
  jumpKey.value = message.key
  jumpRevision.value++
  replies.value.push({ chatId: selected.value, message })
  count.value++
  draft.value = ''
  const chat = current.value
  chat.preview = 'You: ' + body
  chat.time = time
  chat.draft = ''
  chats.value = [chat, ...chats.value.filter((c) => c.id !== selected.value)]
}
function chooseFilter(value: string) {
  filter.value = value
}
function backInbox() {
  if (picker.value) back()
  else switchTab('Chats')
}
</script>

<template>
  <Navigation v-model="path">
    <Screen background-color="#0b0b0b">
      <RelayInbox
        :title="title"
        :chats="filtered"
        :search="search"
        :tab="tab"
        :filter="filter"
        :picker="picker"
        :archived="archived"
        :media="media"
        :menu="menu"
        :shows-list="showsList"
        :unread="unread"
        @open="open"
        @filter="chooseFilter"
        @tab="switchTab"
        @archive="archive"
        @menu="menu = !menu"
        @media="media = true"
        @contacts="contacts"
        @back="backInbox"
        @featured="openFeatured"
      />
    </Screen>
    <Screen v-for="route in path" :key="route" back-button-hidden background-color="#101111">
      <RelayInbox
        v-if="route === 'Contacts'"
        :title="title"
        :chats="filtered"
        :search="search"
        :tab="tab"
        :filter="filter"
        :picker="picker"
        :archived="archived"
        :media="media"
        :menu="menu"
        :shows-list="showsList"
        :unread="unread"
        @open="open"
        @filter="chooseFilter"
        @tab="switchTab"
        @archive="archive"
        @menu="menu = !menu"
        @media="media = true"
        @contacts="contacts"
        @back="backInbox"
        @featured="openFeatured"
      />
      <Grid v-else rows="auto,auto,*,auto" background-color="#101111">
        <Grid row="0" columns="42,41,*,43" height="64" padding="0 9">
          <Pressable col="0" accessibility-label="Back" @click="back">
            <Box height="46" width="36">
              <Image src="./assets/back.png" width="22" height="22" />
            </Box>
          </Pressable>
          <Box col="1">
            <Image
              :src="avatar"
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
              width="41"
              height="41"
              border-radius="21"
              fit="cover"
            />
          </Box>
          <Column col="2" padding-left="10" spacing="2" vertical-alignment="center">
            <Text color="#f4f4f4" font-size="17" font-weight="700">{{ name }}</Text>
            <Text color="#a6aaa7" font-size="12" :text="messageCount(count) + ' messages'" />
          </Column>
          <Box col="3">
            <Pressable
              accessibility-label="Scroll performance"
              height="43"
              width="43"
              border-radius="22"
              background-color="#292b2a"
              @click="togglePanel"
            >
              <Box height="43" width="43">
                <Image src="./assets/gauge.png" width="22" height="22" />
              </Box>
            </Pressable>
          </Box>
        </Grid>
        <Column row="1">
          <Column v-if="panel" padding="9 14" spacing="6" background-color="#1e2923">
            <Grid columns="142,64,78,*" height="38">
              <Pressable
                col="0"
                height="35"
                border-radius="15"
                background-color="#145636"
                accessibility-label="Measure scrolling"
                @click="emit('measure')"
              >
                <Box height="35" width="130">
                  <Text
                    text="Measure scrolling"
                    horizontal-alignment="center"
                    vertical-alignment="center"
                    font-size="13"
                    font-weight="600"
                    color="#ffffff"
                  />
                </Box>
              </Pressable>
              <Pressable
                col="1"
                height="38"
                accessibility-label="Jump to first message"
                @click="seek(true)"
              >
                <Grid columns="18,*" height="38">
                  <Box col="0"><Image src="./assets/up.png" width="14" height="14" /></Box>
                  <Text
                    col="1"
                    text="First"
                    vertical-alignment="center"
                    color="#e2f2df"
                    font-size="13"
                  />
                </Grid>
              </Pressable>
              <Pressable
                col="2"
                height="38"
                accessibility-label="Jump to latest message"
                @click="seek(false)"
              >
                <Grid columns="18,*" height="38">
                  <Box col="0"><Image src="./assets/down.png" width="14" height="14" /></Box>
                  <Text
                    col="1"
                    text="Latest"
                    vertical-alignment="center"
                    color="#e2f2df"
                    font-size="13"
                  />
                </Grid>
              </Pressable>
              <Box col="3" />
            </Grid>
            <Text
              text="Measure native frame time while you scroll."
              color="#bfccbf"
              font-size="12"
            />
          </Column>
        </Column>
        <List
          row="2"
          background-color="#0c1411"
          initial-anchor="end"
          follow-end
          :scroll-to="jumpKey"
          scroll-align="end"
          :scroll-trigger="jumpRevision"
        >
          <Column v-for="(message, index) in history" :key="message.key">
            <Box v-if="index === 0" height="8" />
            <MessageBubble :message="message" :group="group" />
            <Box v-if="index === history.length - 1" height="8" />
          </Column>
        </List>
        <Grid row="3" columns="*,45" padding="8 12 32 12">
          <Box col="0">
            <Input
              v-model="draft"
              :focused="focused"
              @focus="focused = true"
              @blur="focused = false"
              placeholder="Message"
              class="composer"
            />
            <Text
              v-if="draft === ''"
              text="Message"
              horizontal-alignment="left"
              vertical-alignment="center"
              margin-left="12"
              font-size="16"
              color="#999c99"
            />
          </Box>
          <Box col="1">
            <Box v-if="draft.trim().length > 0" class="send">
              <Image src="./assets/send.png" width="21" height="21" />
            </Box>
            <Box v-else class="off">
              <Image src="./assets/send-muted.png" width="21" height="21" />
            </Box>
            <Pressable
              width="45"
              height="45"
              accessibility-label="Send message"
              :disabled="draft.trim().length === 0"
              @click="send"
            >
              <Box />
            </Pressable>
          </Box>
        </Grid>
      </Grid>
    </Screen>
  </Navigation>
</template>
<style scoped>
.composer {
  height: 45;
  margin-right: 8;
  background-color: #262b28;
  border-radius: 23;
  padding: 0 12;
  color: #efefef;
  font-size: 16;
}
.send {
  height: 45;
  width: 45;
  background-color: #20c366;
  border-radius: 23;
}
.off {
  height: 45;
  width: 45;
  background-color: #283d32;
  border-radius: 23;
}
</style>
