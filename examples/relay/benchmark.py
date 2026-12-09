"""Measure process-cold first visible conversation and native scroll frames on the same Android phone."""

import argparse
import json
import re
import struct
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

import cv2
import numpy as np

APPS = {
    "Typewing": "dev.typewing.relay",
    "NitroUI Vue": "com.getcortexlabs.papo",
    "NitroUI React": "com.getcortexlabs.relaynitro",
    "React Native": "com.getcortexlabs.relaynative",
}
TITLE = "Saturday Hike"
LAST = "See you Saturday! 🌿"
OLDER = {
    "Nice! Let’s get an early start.",
    "I’ll bring water and fruit to share.",
    "I do. I’ll send it when I get home.",
    "Cheese for me, thanks!",
}


def visible_title(path, start_ms, bounds, size, density):
    # Android's Winscope metadata timestamps the compositor frames on the device boot clock.
    data = path.read_bytes()
    offset = data.rindex(b"#VV1NSC0PET1ME2#") + 16
    version, _, count = struct.unpack_from("<IQI", data, offset)
    if version != 2:
        raise ValueError("Expected Winscope v2 timestamps")
    times = np.frombuffer(data, "<u8", count=count, offset=offset + 16) / 1e6 - start_ms
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-threads",
            "2",
            "-i",
            str(path),
            "-map",
            "0:v:0",
            "-vf",
            "scale=360:800:flags=lanczos",
            "-fps_mode",
            "passthrough",
            "-enc_time_base",
            "1:1000000",
            "-pix_fmt",
            "gray",
            "-f",
            "rawvideo",
            "pipe:1",
        ]
    )
    frames = np.frombuffer(raw, np.uint8).reshape(-1, 800, 360)
    if len(frames) != count or np.any(np.diff(times) < 0):
        raise ValueError("Screen frames and boot-clock samples disagree")
    x, y, right, _ = bounds
    if right - x > size[0] * 0.82:  # accessibility can expose a merged conversation row
        x += round(82 * density)
        y += round(9 * density)
    x = round(x * 360 / size[0])
    y = round(y * 800 / size[1])
    crop = frames[-1, y : y + 31, x : x + 100]
    yy, xx = np.where(crop > 172)
    if len(xx) < 75:
        raise ValueError("Missing title in settled frame")
    x1, x2 = x + xx.min() - 2, x + xx.max() + 3
    y1, y2 = y + yy.min() - 2, y + yy.max() + 3
    title = frames[-1, y1:y2, x1:x2]
    variants = [cv2.resize(title, None, fx=k, fy=k) for k in (0.85, 0.9, 0.95, 1, 1.05)]
    contrast = title[title > 165].mean() - title[title < 65].mean()
    hits, out = {}, {}
    for i, timestamp in enumerate(times):
        if timestamp < 0:
            continue
        region = frames[i, y1 - 26 : y2 + 36, x1 - 18 : x2 + 25]
        best = 0
        for glyphs in variants:
            scores = cv2.matchTemplate(region, glyphs, cv2.TM_CCOEFF_NORMED)
            _, score, _, (dx, dy) = cv2.minMaxLoc(scores)
            if score >= 0.70:
                h, w = glyphs.shape
                patch = region[dy : dy + h, dx : dx + w]
                best = max(best, patch[glyphs > 165].mean() - patch[glyphs < 65].mean())
        for key, threshold in (("visible_ms", 20), ("contrast80_ms", 0.8 * contrast)):
            if best < threshold:
                hits.pop(key, None)
            elif key in hits:
                out.setdefault(key, round(float(times[hits[key]]), 1))
            else:
                hits[key] = i
        if len(out) == 2:
            return out
    raise ValueError("Title did not match in two consecutive frames")


class Phone:
    def __init__(self, serial):
        self.adb = ["adb", "-s", serial]
        self.activities = {}
        self.hz = int(self.shell("getconf", "CLK_TCK"))
        self.size = list(
            map(int, re.findall(r"(\d+)x(\d+)", self.shell("wm", "size"))[-1])
        )
        self.density = (
            int(re.findall(r"density: (\d+)", self.shell("wm", "density"))[-1]) / 160
        )

    def shell(self, *args, check=True):
        return subprocess.run(
            self.adb + ["shell", *map(str, args)],
            capture_output=True,
            text=True,
            timeout=90,
            check=check,
        ).stdout.strip()

    def ui(self, pkg):
        file = "/data/local/tmp/typewing-relay-window.xml"
        self.shell("uiautomator", "dump", file)
        nodes = ET.fromstring(self.shell("cat", file)).iter("node")
        return [
            (s, list(map(int, re.findall(r"\d+", n.get("bounds")))))
            for n in nodes
            if n.get("package") == pkg
            for s in {n.get("text"), n.get("content-desc")}
            if s
        ]

    def launch(self, pkg):
        output = self.shell("am", "start", "-W", "-n", self.activities[pkg])
        if "LaunchState: COLD" not in output or "Status: ok" not in output:
            raise RuntimeError(output)
        return int(re.search(r"TotalTime: (\d+)", output)[1])

    def stop(self, pkg):
        self.shell("am", "force-stop", pkg)
        if self.shell("pidof", pkg, check=False):
            raise RuntimeError("Process survived force-stop")
        time.sleep(0.4)

    def cold(self, pkg, video, origin, dimensions):
        previous = self.shell("am", "start", "-W", "-n", origin)
        if "Status: ok" not in previous:
            raise RuntimeError("Could not launch the recording backdrop: " + previous)
        self.stop(pkg)
        remote = "/data/local/tmp/typewing-relay-launch.mp4"
        rec = subprocess.Popen(
            self.adb
            + [
                "shell",
                "screenrecord",
                "--size",
                "720x1600",
                "--bit-rate",
                "18000000",
                "--time-limit",
                "2",
                remote,
            ],
            stdout=subprocess.DEVNULL,
        )
        try:
            time.sleep(0.4)
            ttid = self.launch(pkg)
            pid = self.shell("pidof", pkg)
            # Field 22 of /proc/PID/stat is the kernel process birth in ticks since boot.
            fields = (
                self.shell("cat", "/proc/" + pid + "/stat").rsplit(")", 1)[1].split()
            )
            epoch = int(fields[19]) * 1000 / self.hz
            if rec.wait(timeout=10):
                raise RuntimeError("screenrecord failed")
            subprocess.run(
                self.adb + ["pull", remote, str(video)], capture_output=True, check=True
            )
        finally:
            if rec.poll() is None:
                rec.terminate()
                rec.wait(timeout=5)
            self.shell("rm", "-f", remote)
        result = {
            "android_ttid_ms": ttid,
            "process_start_ms": epoch,
            "recording": video.name,
        }
        try:
            result.update(
                visible_title(video, epoch, dimensions, self.size, self.density)
            )
        except (ValueError, subprocess.SubprocessError) as e:
            result["error"] = str(e)
        return result

    def scroll(self, pkg):
        self.stop(pkg)
        self.launch(pkg)
        left, top, right, bottom = next(b for s, b in self.ui(pkg) if s == TITLE)
        self.shell("input", "tap", (left + right) // 2, (top + bottom) // 2)
        for _ in range(3):
            labels = {s for s, _ in self.ui(pkg)}
            if LAST in labels and "10,000 messages" in labels:
                break
        else:
            raise RuntimeError("Thread did not open at the latest message")
        self.shell("dumpsys", "gfxinfo", pkg, "reset")
        w, h = self.size
        for _ in range(10):
            self.shell(
                "input",
                "swipe",
                round(w * 4 / 9),
                round(h * 7 / 24),
                round(w * 4 / 9),
                round(h * 41 / 60),
                230,
            )
            time.sleep(0.085)
        time.sleep(2.2)
        stats = self.shell("dumpsys", "gfxinfo", pkg)
        labels = {s for s, _ in self.ui(pkg)}
        if LAST in labels or labels.isdisjoint(OLDER):
            raise RuntimeError("Gestures did not reach older messages")
        metrics = {}
        for key, pattern in {
            "frames": r"Total frames rendered: (\d+)",
            "janky": r"Janky frames: (\d+)",
            "p95_ms": r"95th percentile: (\d+)ms",
        }.items():
            match = re.search(pattern, stats)
            if not match:
                raise ValueError("Missing Android frame metric " + key)
            metrics[key] = int(match[1])
        return metrics


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("serial")
    parser.add_argument("output", type=Path)
    parser.add_argument("--cold", type=int, default=12)
    parser.add_argument("--scroll", type=int, default=4)
    parser.add_argument(
        "--origin", default="local.relaybench.slate/android.app.Activity"
    )
    args = parser.parse_args()
    if min(args.cold, args.scroll) < 0 or args.cold + args.scroll == 0:
        parser.error("Choose at least one cold or scroll round and nonnegative counts")
    args.output.mkdir(parents=True, exist_ok=False)
    phone = Phone(args.serial)
    bounds = {}
    active_rate = re.search(
        r"renderFrameRate ([0-9.]+)", phone.shell("dumpsys", "display")
    )
    result = {
        "display_refresh_hz": float(active_rate[1]) if active_rate else None,
        "device": phone.shell("getprop", "ro.product.model"),
        "android": phone.shell("getprop", "ro.build.version.release"),
        "screen": phone.size,
        "density": phone.density,
        "clock_ticks_per_second": phone.hz,
        "android_build": phone.shell("getprop", "ro.build.fingerprint"),
        "abi": phone.shell("getprop", "ro.product.cpu.abi"),
        "peak_refresh_rate_setting": phone.shell(
            "settings", "get", "system", "peak_refresh_rate"
        ),
        "animations": {
            k: phone.shell("settings", "get", "global", k)
            for k in [
                "window_animation_scale",
                "transition_animation_scale",
                "animator_duration_scale",
            ]
        },
        "apps": {},
        "cold": [],
        "scroll": [],
    }
    for name, pkg in APPS.items():
        phone.activities[pkg] = phone.shell(
            "cmd", "package", "resolve-activity", "--brief", pkg
        ).splitlines()[-1]
        apk = phone.shell("pm", "path", pkg).splitlines()[0][8:]
        art = phone.shell("pm", "art", "dump", pkg)
        result["apps"][name] = {
            "package": pkg,
            "apk_sha256": phone.shell("sha256sum", apk).split()[0],
            "installed_bytes": int(phone.shell("stat", "-c", "%s", apk)),
            "art": re.search(r"\[status=([^\]]+)\]", art)[1],
        }
        phone.stop(pkg)
        phone.launch(pkg)
        bounds[pkg] = next(b for s, b in phone.ui(pkg) if s == TITLE)
        result["apps"][name]["title_bounds"] = bounds[pkg]
    if len({a["art"] for a in result["apps"].values()}) != 1:
        raise RuntimeError("Select the same ART compilation filter for all four APKs")
    for group, rounds in [("cold", args.cold), ("scroll", args.scroll)]:
        for i in range(rounds):
            for j in (0, 1, 3, 2):
                name = list(APPS)[(i + j) % len(APPS)]
                pkg = APPS[name]
                row = {"round": i + 1, "app": name}
                try:
                    if group == "cold":
                        path = args.output / (f"{i + 1:02d}-" + pkg + ".mp4")
                        row.update(phone.cold(pkg, path, args.origin, bounds[pkg]))
                    else:
                        row.update(phone.scroll(pkg))
                except (
                    RuntimeError,
                    ValueError,
                    StopIteration,
                    subprocess.SubprocessError,
                ) as err:
                    row["error"] = str(err) or "Missing UI element"
                result[group].append(row)
                (args.output / "samples.json").write_text(
                    json.dumps(result, indent=2) + "\n"
                )
                print(group, row, flush=True)
    if any("error" in row for group in ("cold", "scroll") for row in result[group]):
        raise SystemExit(
            "Some attempts failed. See samples.json for each individual result."
        )


if __name__ == "__main__":
    main()
