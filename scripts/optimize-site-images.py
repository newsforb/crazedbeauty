from pathlib import Path
import re
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / 'assets' / 'images' / 'everything'

# Make modern responsive WebP variants while keeping the original JPEG as a fallback.
for source in ASSET_DIR.glob('*.jpg'):
    with Image.open(source) as image:
        image = image.convert('RGB')
        original_width, original_height = image.size
        widths = sorted({w for w in (480, 768, 1024, original_width) if w < original_width} | {original_width})
        for width in widths:
            height = round(original_height * width / original_width)
            resized = image if width == original_width else image.resize((width, height), Image.Resampling.LANCZOS)
            target = source.with_name(f'{source.stem}-{width}.webp')
            resized.save(target, 'WEBP', quality=82, method=6)


def parse_attrs(tag):
    return {m.group(1).lower(): (m.group(2) if m.group(2) is not None else m.group(3))
            for m in re.finditer(r'''([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')''', tag)}

updated = 0
for html_file in ROOT.rglob('*.html'):
    text = html_file.read_text(errors='replace')
    original = text
    # The initial optimization pass handles every image in a given source page.
    # Skip pages that already contain a picture element to avoid nested wrappers.
    if re.search(r'<picture\b', text, flags=re.I):
        continue

    def replace_img(match):
        global updated
        tag = match.group(0)
        attrs = parse_attrs(tag)
        src = attrs.get('src', '')
        if not src.startswith('/assets/images/everything/') or not src.lower().endswith('.jpg'):
            return tag
        source = ROOT / src.lstrip('/')
        if not source.exists():
            return tag
        with Image.open(source) as image:
            width, height = image.size
        sizes = attrs.get('sizes', '(max-width: 680px) 100vw, (max-width: 1100px) 50vw, 700px')
        candidates = []
        for candidate_width in sorted({w for w in (480, 768, 1024, width) if w <= width}):
            candidate = f'{source.stem}-{candidate_width}.webp'
            if source.with_name(candidate).exists():
                candidate_url = src.rsplit('/', 1)[0] + '/' + candidate
                candidates.append(f'{candidate_url} {candidate_width}w')
        source_tag = (f'<source type="image/webp" srcset="{", ".join(candidates)}" sizes="{sizes}"/>')

        # Preserve author-provided attributes, but set intrinsic dimensions and browser hints.
        attrs['width'] = str(width)
        attrs['height'] = str(height)
        attrs.setdefault('loading', 'lazy')
        attrs.setdefault('decoding', 'async')
        attrs.setdefault('sizes', sizes)
        attr_order = ['src', 'alt', 'width', 'height', 'loading', 'decoding', 'sizes', 'style']
        rendered = []
        for key in attr_order:
            if key in attrs:
                rendered.append(f'{key}="{attrs.pop(key)}"')
        for key, value in attrs.items():
            rendered.append(f'{key}="{value}"')
        img_tag = '<img ' + ' '.join(rendered) + '/>'
        updated += 1
        return '<picture>' + source_tag + img_tag + '</picture>'

    text = re.sub(r'<img\b[^>]*>', replace_img, text, flags=re.I)
    if text != original:
        html_file.write_text(text)

print(f'Updated {updated} responsive image instances across HTML pages.')
