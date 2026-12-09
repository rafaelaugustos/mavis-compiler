export interface Chat {
  id: number
  name: string
  preview: string
  time: string
  minute: number
  avatar: string
  unread: number
  group: boolean
  favorite: boolean
  archived: boolean
  lastBody: string
  yesterday: boolean
  draft: string
}
export interface HistoryRow {
  key: string
  day: boolean
  body: string
  author: string
  mine: boolean
  photo: boolean
  time: string
}
export interface Reply {
  chatId: number
  message: HistoryRow
}

export interface SearchState {
  text: string
}
