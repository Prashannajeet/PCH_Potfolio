"""Explicit boundary between public photography files and other local projects."""
import json
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'photography-site'


def public_files():
    names = {
        'index.html', 'portfolio.html', 'bandhavgarh.html', 'birds.html',
        'contact.html', 'admin.html', 'styles.css', 'site.js', 'gallery.js', 'experience.js',
        '.nojekyll', 'assets/waves.svg', 'assets/portfolio.json', 'assets/categories.json',
        'template-demo/index.html', 'assets/brand.json', 'assets/brand/monogram.svg',
        'assets/brand/wordmark.svg', 'assets/brand/favicon.svg',
        'assets/brand/pc-photography-watermark.png',
    }
    catalog = json.loads((ROOT / 'assets/portfolio.json').read_text())
    for photo in catalog:
        for key in ('thumb', 'medium', 'full'):
            name = photo[key].removeprefix('./')
            path = PurePosixPath(name)
            if path.is_absolute() or '..' in path.parts or not name.startswith('assets/photographs/'):
                raise ValueError(f'Not a public photograph: {name}')
            names.add(name)
    for name in names:
        path = ROOT / name
        if not path.is_file() or not path.resolve().is_relative_to(ROOT):
            raise ValueError(f'Missing or external public file: {name}')
    return sorted(names)
