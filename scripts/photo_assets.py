"""Create colour-managed, size-limited web derivatives of source photographs."""
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'photographs'


def export_photo(image, slug):
    OUT.mkdir(parents=True, exist_ok=True)
    image = ImageOps.exif_transpose(image)
    embedded_profile = image.info.get('icc_profile')
    srgb_profile = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB'))
    if embedded_profile:
        image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(BytesIO(embedded_profile)), srgb_profile, outputMode='RGB')
    else:
        image = image.convert('RGB')
    width, height = image.size
    paths = {}
    for label, side, extension, quality in [('thumb', 720, 'webp', 84), ('medium', 1400, 'webp', 86), ('full', 2560, 'jpg', 90)]:
        copy = image.copy()
        copy.thumbnail((side, side), Image.Resampling.LANCZOS)
        name = f'{slug}-{label}.{extension}'
        copy.save(OUT / name, quality=quality, icc_profile=srgb_profile.tobytes(), **({'optimize': True, 'progressive': True} if extension == 'jpg' else {'method': 6}))
        paths[label] = f'./assets/photographs/{name}'
    return {**paths, 'width': width, 'height': height}
