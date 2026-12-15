"""Create a photography-only preview and deployment directory."""
import json
import shutil
import os
import tempfile
from pathlib import PurePosixPath
from portfolio_public import ROOT, PUBLIC, public_files


def build():
    files = public_files()
    marker = PUBLIC / '.portfolio-build.json'
    if PUBLIC.exists() and any(PUBLIC.iterdir()) and not marker.is_file():
        raise ValueError('Refusing to overwrite a directory not owned by the portfolio build')
    previous = json.loads(marker.read_text())['files'] if marker.exists() else []
    PUBLIC.mkdir(exist_ok=True)
    for name in files:
        destination = PUBLIC / name
        if not destination.resolve().is_relative_to(PUBLIC.resolve()):
            raise ValueError(f'External destination: {name}')
        destination.parent.mkdir(parents=True, exist_ok=True)
        source = ROOT / name
        if destination.is_file():
            left, right = source.stat(), destination.stat()
            if left.st_size == right.st_size and left.st_mtime_ns == right.st_mtime_ns:
                continue
        # Keep active previews intact and avoid rehydrating unchanged iCloud assets.
        with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False) as stream:
            temporary = stream.name
        try:
            shutil.copy2(source, temporary)
            os.replace(temporary, destination)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)
    for name in set(previous) - set(files):
        path = PurePosixPath(name)
        if path.is_absolute() or '..' in path.parts:
            raise ValueError(f'Invalid previous build path: {name}')
        destination = PUBLIC / name
        if destination.is_file() and destination.resolve().is_relative_to(PUBLIC.resolve()):
            destination.unlink()
    marker.write_text(json.dumps({'project': 'prashannajeet-photography', 'files': files}, indent=2))
    print(f'Photography-only site: {PUBLIC} ({len(files)} public files)')


if __name__ == '__main__':
    build()
