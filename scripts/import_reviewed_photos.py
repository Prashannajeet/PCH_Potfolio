"""Import an explicitly reviewed selection, replacing duplicate entries by ID."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

from photo_assets import export_photo
from portfolio_categories import normalize_catalog

ROOT = Path(__file__).resolve().parents[1]
Image.MAX_IMAGE_PIXELS = 220_000_000


def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            result.update(chunk)
    return result.hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('selection', type=Path)
    args = parser.parse_args()
    selection = json.loads(args.selection.read_text())
    path = ROOT / 'assets/portfolio.json'
    catalog = json.loads(path.read_text())
    by_id = {photo['id']: photo for photo in catalog}
    additions = []
    ids, hashes = set(), set()
    for entry in selection['entries']:
        ident = entry['id']
        source = (args.source / entry['source']).resolve()
        if not source.is_relative_to(args.source.resolve()):
            raise ValueError('Source must stay within the supplied photo folder')
        if ident in ids or entry['sha256'] in hashes:
            raise ValueError('Repeated photo ID or source in reviewed selection')
        ids.add(ident)
        hashes.add(entry['sha256'])
        if digest(source) != entry['sha256']:
            raise ValueError('Source changed since review: ' + entry['source'])
        if entry['action'] == 'refresh' and ident not in by_id:
            raise ValueError('Cannot refresh an unknown photograph: ' + ident)
        old = by_id.get(ident)
        if entry['action'] == 'add' and old and old.get('source_sha256') != entry['sha256']:
            raise ValueError('New ID collides with another photograph: ' + ident)
        if old and old.get('source_sha256') == entry['sha256']:
            print('Already imported: ' + ident, flush=True)
            continue
        with Image.open(source) as image:
            width, height = image.size
            # Decode oversized JPEG exports at a suitable web-export resolution.
            image.draft('RGB', (3500, 3500))
            exported = export_photo(image, ident + '-' + selection['release'])
            exported.update(width=width, height=height)
        if any((ROOT / exported[key]).stat().st_size > 5 * 1024**2 for key in ('thumb', 'medium', 'full')):
            raise ValueError('A web derivative exceeds 5 MB: ' + ident)
        if old:
            photo = {**old, **exported, 'source_sha256': entry['sha256'],
                     'has_embedded_watermark': bool(entry.get('has_embedded_watermark', False))}
            old.update(normalize_catalog([photo])[0])
        else:
            photo = {'id': ident, 'title': entry['title'], 'alt': entry['alt'],
                     'primary_category': entry['primary_category'],
                     'collection': entry.get('collection', selection.get('collection', 'bcc-selection')),
                     'source_sha256': entry['sha256'], **exported}
            photo['has_embedded_watermark'] = bool(entry.get('has_embedded_watermark', False))
            additions.append(normalize_catalog([photo])[0])
        print('Prepared ' + entry['action'] + ': ' + ident, flush=True)
    if additions:
        target = selection.get('insert_after_category', additions[0]['main_category'])
        positions = [index for index, photo in enumerate(catalog) if photo['main_category'] == target]
        insert = max(positions) + 1 if positions else len(catalog)
        catalog[insert:insert] = additions
    catalog = normalize_catalog(catalog)
    path.write_text(json.dumps(catalog, indent=2) + '\n')
    print(f'Portfolio contains {len(catalog)} unique entries.', flush=True)


if __name__ == '__main__':
    main()
