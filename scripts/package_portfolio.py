"""Package only the public site, keeping reviews and original photos private."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from portfolio_public import public_files

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output' / 'portfolio-redesign-2026'
OUT.mkdir(parents=True, exist_ok=True)
files = public_files()
archive = OUT / 'prashannajeet-redesign-2026-12-01.zip'
with ZipFile(archive, 'w', ZIP_DEFLATED) as package:
    for name in files:
        path = ROOT / name
        if not path.is_file():
            raise FileNotFoundError(path)
        package.write(path, name)
    corrupt = package.testzip()
    if corrupt:
        raise ValueError(f'Invalid archive entry: {corrupt}')
(OUT / 'package-manifest.json').write_text(json.dumps({'archive': archive.name, 'files': files, 'bytes': archive.stat().st_size}, indent=2))
print(json.dumps({'archive': str(archive), 'files': len(files), 'size_mb': round(archive.stat().st_size / 1024**2, 2)}, indent=2))
