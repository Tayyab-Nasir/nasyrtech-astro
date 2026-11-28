"""Formalize existing concept wordmarks; requires fonttools==4.66.1 and brotli==1.2.0."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

root = Path(__file__).resolve().parent.parent
source = root / 'public/fonts/archivo-latin-wght-normal.woff2'
out = root / 'public/images/identities'
out.mkdir(parents=True, exist_ok=True)
for name, weight, tracking in [('VORA', 450, 190), ('FORME', 350, 225), ('ORBIT', 650, 100)]:
    font = instantiateVariableFont(TTFont(source), {'wght': weight}, inplace=False)
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    cursor, paths = 160, []
    cap = font['OS/2'].sCapHeight
    for letter in name:
        glyph = glyphs[cmap[ord(letter)]]
        pen = SVGPathPen(glyphs)
        glyph.draw(TransformPen(pen, (1, 0, 0, -1, cursor, cap + 160)))
        paths.append(pen.getCommands())
        cursor += glyph.width + tracking
    width, height = cursor - tracking + 160, cap + 320
    for tone, color in [('black', '#161616'), ('white', '#fcfcfa'), ('blue', '#2447ff')]:
        markup = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title"><title id="title">{name} original concept wordmark</title><g fill="{color}">' + ''.join(f'<path d="{p}"/>' for p in paths) + '</g></svg>'
        (out / f'{name.lower()}-{tone}.svg').write_text(markup, encoding='utf8')
print('Outlined three existing concept wordmarks in black, white and royal blue.')
