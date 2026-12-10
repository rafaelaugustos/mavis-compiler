/** A folder's name as a word of a type name: `task-list` is `TaskList`. */
function word(folder: string): string {
  return folder
    .split(/[^A-Za-z0-9]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

/**
 * The names of components whose files share a name, each qualified by the nearest folder that
 * tells them apart: `tasks/Row.vue` and `notes/Row.vue` are `TasksRow` and `NotesRow`. When no
 * one folder does, the whole path of folders qualifies it. A name that is not shared stays as it
 * is. What would still collide with another component is left out, to be refused.
 */
export function qualifiedNames(
  files: readonly { path: string; name: string }[],
): Map<string, string> {
  const byName = new Map<string, string[]>()
  for (const { path, name } of files) byName.set(name, [...(byName.get(name) ?? []), path])
  const named = new Map<string, string>()
  const taken = new Set<string>()
  for (const [name, paths] of byName) {
    if (paths.length > 1) continue
    named.set(paths[0]!, name)
    taken.add(name)
  }
  for (const [name, paths] of byName) {
    if (paths.length < 2) continue
    const folders = paths.map((path) => path.split('/').slice(0, -1).reverse())
    const deepest = Math.max(...folders.map((each) => each.length))
    let chosen: string[] | undefined
    for (let depth = 0; depth < deepest && !chosen; depth++) {
      const words = folders.map((each) => word(each[depth] ?? ''))
      if (words.every((each) => /^[A-Z]/.test(each)) && new Set(words).size === words.length)
        chosen = words.map((each) => each + name)
    }
    chosen ??= folders.map((each) => [...each].reverse().map(word).join('') + name)
    if (!chosen.every((each) => /^[A-Z]/.test(each)) || new Set(chosen).size < chosen.length)
      continue
    chosen.forEach((each, i) => {
      if (taken.has(each)) return
      named.set(paths[i]!, each)
      taken.add(each)
    })
  }
  return named
}
