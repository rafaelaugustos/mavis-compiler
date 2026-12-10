import { describe, expect, it } from 'vitest'
import {
  distTag,
  inOrder,
  manifests,
  refuseTag,
  withVersion,
  type Manifest,
} from '../scripts/release.js'

const all = manifests()
const version = all[0]!.version

describe('a release', () => {
  it('publishes every package after the ones it depends on', () => {
    const order = inOrder(all).map(({ name }) => name)
    expect([...order].sort()).toEqual(all.map(({ name }) => name).sort())
    for (const manifest of all) {
      for (const dependency of Object.keys(manifest.dependencies ?? {})) {
        if (order.includes(dependency)) {
          expect(order.indexOf(dependency)).toBeLessThan(order.indexOf(manifest.name))
        }
      }
    }
    expect(order.at(-1)).toBe('@rafaelaugusto/create-mavis-compiler')
  })

  it('refuses packages that depend on each other', () => {
    const a = { name: 'a', version: '1.0.0', dependencies: { b: '1.0.0' } }
    const b = { name: 'b', version: '1.0.0', dependencies: { a: '1.0.0' } }
    expect(() => inOrder([a, b])).toThrow('a → b → a: they depend on each other')
  })

  it('is of the version every package is at', () => {
    expect(refuseTag(`v${version}`, all)).toEqual([])
    expect(refuseTag(version, all)).toEqual([`${version} is not a version tag, as v0.1.0`])
    expect(refuseTag('v9.9.9', all)).toEqual(
      expect.arrayContaining([
        `@rafaelaugusto/mavis-compiler is at ${version}`,
        `@rafaelaugusto/create-mavis-compiler is at ${version}`,
      ]),
    )
  })

  it('refuses a package that names another at a version that is not its own', () => {
    const ir = { name: '@rafaelaugusto/mavis-compiler-ir', version: '1.0.0' }
    const loose = {
      name: '@rafaelaugusto/mavis-compiler-swiftui',
      version: '1.0.0',
      dependencies: { '@rafaelaugusto/mavis-compiler-ir': '^1.0.0', vue: '^3.5.0' },
    }
    const tested = {
      name: '@rafaelaugusto/create-mavis-compiler',
      version: '1.0.0',
      devDependencies: { '@rafaelaugusto/mavis-compiler-ir': '0.9.0' },
    }
    expect(refuseTag('v1.0.0', [ir, loose, tested])).toEqual([
      '@rafaelaugusto/mavis-compiler-swiftui depends on @rafaelaugusto/mavis-compiler-ir@^1.0.0',
      '@rafaelaugusto/create-mavis-compiler depends on @rafaelaugusto/mavis-compiler-ir@0.9.0',
    ])
  })

  it('goes out under next when its version has a dash', () => {
    expect(distTag('0.2.0')).toBe('latest')
    expect(distTag('0.2.0-rc.1')).toBe('next')
  })

  it('moves every package and the pins between them to the next version, and nothing else', () => {
    const next = all.map((manifest) => withVersion(manifest, '0.2.0', all))
    expect(refuseTag('v0.2.0', next)).toEqual([])
    const compiler = next.find(
      ({ name }) => name === '@rafaelaugusto/mavis-compiler',
    )! as Manifest & Record<string, unknown>
    const before = all.find(({ name }) => name === '@rafaelaugusto/mavis-compiler')! as Manifest &
      Record<string, unknown>
    expect({ ...compiler, version, dependencies: before.dependencies }).toEqual(before)
  })
})
