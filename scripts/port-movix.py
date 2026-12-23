#!/usr/bin/env python3
"""
Copies the reusable Movix player modules into Moveo, verbatim.

Source : https://github.com/movixstream/MovixOpenSource (CC BY-NC 4.0)
Usage  : python3 scripts/port-movix.py /path/to/MovixOpenSource

Only three things change in a copied file: an attribution header is added,
relative import paths are rewritten for Moveo's layout, and the handful of
explicit REPLACEMENTS listed below are applied. Re-running it on a newer Movix
checkout therefore shows exactly what upstream changed.
"""
import os
import re
import subprocess
import sys

# movix path (relative to the Movix root) -> moveo path
FILES = {
    "src/utils/subtitlePreferences.ts": "lib/movix/subtitlePreferences.ts",
    "src/utils/subtitleFormatting.ts": "lib/movix/subtitleFormatting.ts",
    "src/utils/subtitleDelivery.ts": "lib/movix/subtitleDelivery.ts",
    "src/utils/subtitleCustomFont.ts": "lib/movix/subtitleCustomFont.ts",
    "src/utils/subtitleFontLoader.ts": "lib/movix/subtitleFontLoader.ts",
    "src/utils/languageAliases.ts": "lib/movix/languageAliases.ts",
    "src/services/subtitles/autoSync.ts": "lib/movix/subtitleAutoSync.ts",
    "src/hooks/useSubtitleAutoSync.ts": "lib/movix/useSubtitleAutoSync.ts",
    "src/hooks/useSubtitlePreferences.ts": "lib/movix/useSubtitlePreferences.ts",
    "src/utils/hlsBufferBudget.ts": "lib/movix/hlsBufferBudget.ts",
    "src/utils/tvPlatform.ts": "lib/movix/tvPlatform.ts",
    "src/utils/hlsQuality.ts": "lib/movix/hlsQuality.ts",
    "src/utils/nativeAudioTracks.ts": "lib/movix/nativeAudioTracks.ts",
    "src/utils/safePlay.ts": "lib/movix/safePlay.ts",
    "src/utils/playerKeyboardNavigation.ts": "lib/movix/playerKeyboardNavigation.ts",
    "src/utils/skipSegmentPrefs.ts": "lib/movix/skipSegmentPrefs.ts",
    "src/utils/nextContentPrefs.ts": "lib/movix/nextContentPrefs.ts",
    "src/services/seekThumbnails/aesCbc.ts": "lib/movix/seekThumbnails/aesCbc.ts",
    "src/services/seekThumbnails/hlsTarget.ts": "lib/movix/seekThumbnails/hlsTarget.ts",
    "src/services/seekThumbnails/media.ts": "lib/movix/seekThumbnails/media.ts",
    "src/services/seekThumbnails/mp4Keyframe.ts": "lib/movix/seekThumbnails/mp4Keyframe.ts",
    "src/services/seekThumbnails/protocol.ts": "lib/movix/seekThumbnails/protocol.ts",
    "src/services/seekThumbnails/seekThumbnailer.ts": "lib/movix/seekThumbnails/seekThumbnailer.ts",
    "src/services/seekThumbnails/spriteSheet.ts": "lib/movix/seekThumbnails/spriteSheet.ts",
    "src/services/seekThumbnails/tsKeyframe.ts": "lib/movix/seekThumbnails/tsKeyframe.ts",
    "src/workers/seekThumbnails.worker.ts": "lib/movix/seekThumbnails/seekThumbnails.worker.ts",
    # Upstream tests, run against the ported copies.
    "tests/hlsBufferBudget.test.ts": "tests/movix-hlsBufferBudget.test.ts",
    "tests/subtitleAutoSync.test.ts": "tests/movix-subtitleAutoSync.test.ts",
    "tests/subtitleDelivery.test.ts": "tests/movix-subtitleDelivery.test.ts",
    "tests/subtitlePreferences.test.ts": "tests/movix-subtitlePreferences.test.ts",
    "tests/subtitleCustomFont.test.ts": "tests/movix-subtitleCustomFont.test.ts",
    "tests/seekThumbnails.test.ts": "tests/movix-seekThumbnails.test.ts",
    "tests/seekThumbnailFixtures.ts": "tests/seekThumbnailFixtures.ts",
}

# Targeted edits, applied after import rewriting: moveo path -> [(old, new)]
REPLACEMENTS: dict[str, list[tuple[str, str]]] = {
    "tests/movix-subtitlePreferences.test.ts": [
        ("'../src/utils/subtitlePreferences.ts'", "'../lib/movix/subtitlePreferences.ts'"),
    ],
}

# Upstream modules that are imported but not needed by Moveo's copy.
IMPORT_ALIASES = {"@/utils/subtitlePreferences": "src/utils/subtitlePreferences",
                  "@/utils/subtitleFontLoader": "src/utils/subtitleFontLoader",
                  "@/utils/subtitleCustomFont": "src/utils/subtitleCustomFont"}

IMPORT_RE = re.compile(r"""(from\s+|import\s*\(\s*|new URL\(\s*)(['"])(\.\.?/[^'"]+|@/[^'"]+)\2""")


def resolve(source: str, spec: str):
    if spec.startswith("@/"):
        base = IMPORT_ALIASES.get(spec, "src/" + spec[2:])
    else:
        base = os.path.normpath(os.path.join(os.path.dirname(source), spec))
    for candidate in (base, base + ".ts", base + ".tsx"):
        if candidate in FILES:
            return candidate
    return None


def rewrite(source: str, target: str, text: str) -> str:
    def replace(match):
        prefix, quote, spec = match.groups()
        found = resolve(source, spec)
        if not found:
            return match.group(0)
        relative = os.path.relpath(FILES[found], os.path.dirname(target))
        if not relative.startswith("."):
            relative = "./" + relative
        if not spec.endswith((".ts", ".tsx")):
            relative = re.sub(r"\.tsx?$", "", relative)
        return f"{prefix}{quote}{relative}{quote}"

    return IMPORT_RE.sub(replace, text)


def main() -> None:
    movix = sys.argv[1]
    commit = subprocess.check_output(["git", "-C", movix, "rev-parse", "--short", "HEAD"], text=True).strip()
    for source, target in FILES.items():
        with open(os.path.join(movix, source), encoding="utf-8") as handle:
            text = handle.read()
        text = rewrite(source, target, text)
        for old, new in REPLACEMENTS.get(target, []):
            if old not in text:
                raise SystemExit(f"{target}: replacement not found: {old}")
            text = text.replace(old, new)
        header = (
            f"// Ported from Movix ({source} @ {commit}) — https://github.com/movixstream/MovixOpenSource\n"
            "// Licence CC BY-NC 4.0, non-commercial use only. See lib/movix/NOTICE.md.\n"
        )
        if target.startswith("tests/"):
            # Upstream tests are not written against Moveo's strictness settings;
            # they are verified by running them.
            header += "// @ts-nocheck\n"
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "w", encoding="utf-8") as handle:
            handle.write(header + text)
    with open(os.path.join(movix, "LICENSE"), encoding="utf-8") as handle:
        license_text = handle.read()
    with open("lib/movix/LICENSE", "w", encoding="utf-8") as handle:
        handle.write(license_text)
    print(f"ported {len(FILES)} files from Movix @ {commit}")


if __name__ == "__main__":
    main()
