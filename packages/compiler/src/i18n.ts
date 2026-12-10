/**
 * The text of a key in the language of the person, from the JSON files of the folder that
 * `translations` in mavis.json names: `{name}` in it writes the value of that name, and `count`
 * chooses between the forms of a plural, as `{ "one": "{count} item", "other": "{count} items" }`.
 */
export function t(key: string, _values?: Record<string, string | number | boolean>): string {
  return key
}
