import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const hasSwift = spawnSync('xcrun', ['--find', 'swiftc']).status === 0

const helper = readFileSync(new URL('../templates/TwComputed.swift', import.meta.url), 'utf8')

/**
 * A computed value keeps what it computed until a key or an observed field changes, and tells
 * whoever showed it when a field does. Keys say whether a value is the same one: the same
 * storage of an array, the same object, or the same number by `Object.is`.
 */
const program = `
import Observation

@Observable final class Item {
    var done: Bool
    init(_ done: Bool) { self.done = done }
}

func check(_ condition: Bool, _ what: String) {
    if !condition { print("FAILED: " + what) }
}

@main struct Main {
    static func main() {
        var items = [Item(false), Item(true)]
        var runs = 0
        let box = TwComputed<Int>()
        func done() -> Int {
            box.value(of: [TwSame(items)], observing: true) {
                runs += 1
                return items.filter { $0.done }.count
            }
        }
        check(done() == 1 && runs == 1, "first read computes")
        check(done() == 1 && runs == 1, "second read is kept")
        var told = false
        withObservationTracking({ _ = done() }, onChange: { told = true })
        items[0].done = true
        check(told, "a changed field tells the view")
        check(done() == 2 && runs == 2, "a changed field computes again")
        items.append(Item(true))
        check(done() == 3 && runs == 3, "an array with an element more computes again")
        let kept = items
        items[1] = Item(false)
        check(done() == 2 && runs == 4, "an element replaced in place computes again")
        check(kept.count == 3, "a kept array is not changed")
        check(TwSame(0.0) != TwSame(-0.0), "-0 is not 0")
        check(TwSame(Double.nan) == TwSame(-Double.nan), "NaN is NaN")
        let object = Item(false)
        check(TwSame(object) == TwSame(object) && TwSame(object) != TwSame(Item(false)), "objects")
        check(TwSame([Int]()) == TwSame([Int]()), "empty arrays")
        print("done")
    }
}
`

it.skipIf(!hasSwift)(
  'keeps computed values until what they read changes',
  () => {
    const directory = mkdtempSync(join(tmpdir(), 'typewing-computed-'))
    try {
      const binary = join(directory, 'computed')
      writeFileSync(join(directory, 'TwComputed.swift'), helper)
      writeFileSync(join(directory, 'main.swift'), program)
      const built = spawnSync(
        'xcrun',
        [
          'swiftc',
          '-parse-as-library',
          '-target',
          'arm64-apple-macos14.0',
          '-o',
          binary,
          join(directory, 'TwComputed.swift'),
          join(directory, 'main.swift'),
        ],
        { encoding: 'utf8' },
      )
      expect(built.stderr).not.toContain('error:')
      expect(spawnSync(binary, { encoding: 'utf8' }).stdout.trim()).toBe('done')
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  },
  120_000,
)
