# Makes the PDF's three fonts from the site's own. Needs `pip install fonttools brotli`.
import tempfile
from pathlib import Path

from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = Path(__file__).parent
SITE = HERE.parents[1] / "node_modules/@fontsource-variable"
EXTRAS = ["GSUB", "GPOS", "GDEF", "STAT", "HVAR", "MVAR", "gasp", "DSIG", "prep", "fpgm", "cvt "]


def make(name, family, axis, at):
    parts = []
    with tempfile.TemporaryDirectory() as folder:
        for letters in ("latin", "latin-ext", "vietnamese"):
            font = instancer.instantiateVariableFont(TTFont(SITE / family / f"files/{family}-{letters}-{axis}-normal.woff2"), at)
            font.flavor = None
            for table in EXTRAS:
                if table in font:
                    del font[table]
            parts.append(f"{folder}/{letters}.ttf")
            font.save(parts[-1])
        Merger().merge(parts).save(HERE / f"{name}.ttf")


make("geist", "geist", "wght", {"wght": 400})
make("geist-semibold", "geist", "wght", {"wght": 600})
make("newsreader", "newsreader", "opsz", {"wght": 430, "opsz": 60})
