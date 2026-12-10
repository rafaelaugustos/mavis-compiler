export interface Owner {
  name: string
  nickname?: string
}

export interface Pet {
  name: string
  owner: Owner
}

export interface Tag {
  label: string
}

export interface Unused {
  when: Date
}

export const LIMIT = 3

export function describe(pet: Pet): string {
  return pet.name
}
