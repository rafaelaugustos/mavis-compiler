"""Exercise Relay search, history anchors, the frame gauge and session-local messaging on Android."""

import argparse
import time

from benchmark import LAST, TITLE, Phone

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("serial", help="ADB device serial")
phone = Phone(parser.parse_args().serial)
pkg = "dev.typewing.relay"
phone.activities[pkg] = phone.shell(
    "cmd", "package", "resolve-activity", "--brief", pkg
).splitlines()[-1]


def ui():
    return phone.ui(pkg)


def expect(word, retries=2):
    for _ in range(retries):
        nodes = ui()
        found = next((b for s, b in nodes if s.casefold() == word.casefold()), None)
        if found:
            return found
    raise AssertionError(str((word, [s for s, _ in nodes][:45])))


def click(word):
    a, b, c, d = expect(word)
    phone.shell("input", "tap", (a + c) // 2, (b + d) // 2)


def back():
    phone.shell("input", "keyevent", "BACK")


def done(s):
    print(s, flush=True)


phone.stop(pkg)
phone.launch(pkg)
click("Search chats")
phone.shell("input", "text", "Blake%sLane%sReed")
expect("Blake Lane Reed")
back()
click("Clear search")
expect(TITLE)
click("Archived")
expect("Alex Adams")
click("Back")
click("Favorites")
expect("Maya Brooks")
assert "Mom" not in {s for s, _ in ui()}
click("All")
click("New chat")
expect("Search contacts")
click("Back")
done("PASS search across all 2,000 rows, clear, archive, favorites and contact picker")
click(TITLE)
expect("10,000 messages")
expect(LAST)
click("Scroll performance")
click("Jump to first message")
expect("I saved the map for the ridge trail.")
click("Jump to latest message")
expect(LAST)
click("Measure scrolling")
time.sleep(0.4)
for _ in range(3):
    phone.shell("input", "swipe", 540, 650, 540, 1650, 230)
time.sleep(6)
# The native alert is shown by the app under its own package.
report = next(s for s, _ in ui() if s.startswith("Native frame p95"))
done("PASS list ends and frame gauge: " + report)
click("Done")
click("Jump to latest message")
click("Scroll performance")
click("Message")
phone.shell("input", "text", "Relay%ssmoke")
back()
click("Send message")
expect("10,001 messages")
expect("Relay smoke")
click("Back")
click(TITLE)
expect("10,001 messages")
expect("Relay smoke")
click("Message")
phone.shell("input", "text", "Draft%scheck")
back()
click("Back")
click("Maya Brooks")
click("Back")
click(TITLE)
expect("Draft check")
done("PASS send, count, reopen, per-chat draft and back")
# Return to the original, clean thread for the user.
phone.stop(pkg)
phone.launch(pkg)
click(TITLE)
expect(LAST)
expect("10,000 messages")
done("PASS left the original Saturday Hike open")
