export interface Sender {
  name: string
  isKnown: boolean
}

export interface Message {
  id: number
  sender: Sender
  subject: string
  words: number
  isRead: boolean
}
