#!/usr/bin/env python3
"""
Rebuild public/assets/fonts/anek-devanagari.woff2 so it holds only the Hindi
shapes the site actually uses (a few KB instead of 700 KB).

Run this whenever Hindi text in src/ changes:

    npm install --no-save @fontsource-variable/anek-devanagari
    pip install fonttools brotli uharfbuzz
    python3 tools/subset-hindi.py

How it works: every Hindi phrase found in src/*.js is shaped with HarfBuzz,
exactly as a browser would, and only the glyphs that come out are kept.
Hindi that is added later without re-running this still displays; the browser
falls back to the phone's own Hindi font for it, which looks slightly different.
"""
import glob
import os
import re
import sys

import uharfbuzz as hb
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    ROOT, "node_modules/@fontsource-variable/anek-devanagari/files/anek-devanagari-devanagari-wdth-normal.woff2")
TARGET = os.path.join(ROOT, "public/assets/fonts/anek-devanagari.woff2")

phrases = set()
for path in glob.glob(os.path.join(ROOT, "src", "*.js")):
    with open(path, encoding="utf-8") as handle:
        phrases.update(re.findall(r"[\u0900-\u097F][\u0900-\u097F\u200c\u200d ]*", handle.read()))
words = sorted({word for phrase in phrases for word in phrase.split()})
if not words:
    sys.exit("No Hindi text found in src/")

# Shape with the uncompressed font to learn which glyphs are really drawn.
font = TTFont(SOURCE)
font.flavor = None
plain = os.path.join(os.path.dirname(TARGET), ".anek-devanagari-source.ttf")
font.save(plain)
with open(plain, "rb") as handle:
    hb_font = hb.Font(hb.Face(handle.read()))
os.remove(plain)
order = font.getGlyphOrder()
glyphs = {".notdef", "space"} & set(order)
for word in words:
    buffer = hb.Buffer()
    buffer.add_str(word)
    buffer.guess_segment_properties()
    hb.shape(hb_font, buffer)
    glyphs.update(order[info.codepoint] for info in buffer.glyph_infos)
letters = sorted({char for word in words for char in word})

options = subset.Options()
options.layout_features = ["*"]
options.layout_closure = False
options.name_IDs = [1, 2, 3, 4, 6]
options.notdef_outline = True
options.hinting = False
subsetter = subset.Subsetter(options)
subsetter.populate(glyphs=sorted(glyphs), text="".join(letters))
subsetter.subset(font)
font = instancer.instantiateVariableFont(font, {"wght": 700, "wdth": 110})
font.flavor = "woff2"
font.save(TARGET)
print(f"{len(words)} words, {len(letters)} letters, {font['maxp'].numGlyphs} glyphs -> "
      f"{os.path.relpath(TARGET, ROOT)} ({os.path.getsize(TARGET)} bytes)")
