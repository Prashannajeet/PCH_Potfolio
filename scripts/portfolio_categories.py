"""Shared editorial taxonomy used by every catalog exporter and page builder."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFINITIONS = json.loads((ROOT / 'assets/categories.json').read_text())
CATEGORIES = DEFINITIONS['categories']
MAIN_CATEGORIES = DEFINITIONS['main_categories']
LEAVES = {key for key, value in CATEGORIES.items() if value['selectable']}
REVIEWED = json.loads((ROOT / 'partials/category-assignments.json').read_text())


def category_path(primary):
    result = []
    while primary:
        if primary in result or primary not in CATEGORIES:
            raise ValueError('Invalid category hierarchy: ' + str(primary))
        result.append(primary)
        primary = CATEGORIES[primary]['parent']
    return result


def normalize_catalog(catalog):
    result = []
    for photo in catalog:
        primary = REVIEWED.get(photo['id']) or photo.get('primary_category')
        if not primary:
            tags = photo.get('categories', [])
            candidates = [tag for tag in tags if tag in LEAVES]
            if len(candidates) == 1:
                primary = candidates[0]
            elif tags == ['wildlife']:
                primary = 'wildlife'
            else:
                raise ValueError('Editorial category review required: ' + photo['id'])
        if primary not in LEAVES:
            raise ValueError('Select a subject category, not an umbrella: ' + photo['id'])
        path = category_path(primary)
        result.append({**photo, 'primary_category': primary, 'main_category': path[-1], 'categories': path})
    validate_catalog(result)
    return result


def validate_catalog(catalog):
    ids = [photo['id'] for photo in catalog]
    if len(ids) != len(set(ids)):
        raise ValueError('Repeated photograph IDs')
    for photo in catalog:
        primary = photo.get('primary_category')
        if primary not in LEAVES or photo['categories'] != category_path(primary):
            raise ValueError('Invalid or overlapping subject categories: ' + photo['id'])
        if photo.get('main_category') != category_path(primary)[-1] or photo['main_category'] not in MAIN_CATEGORIES:
            raise ValueError('Photograph must belong to exactly one of the five main categories: ' + photo['id'])
        if photo['id'] in REVIEWED and primary != REVIEWED[photo['id']]:
            raise ValueError('Category contradicts the visual review: ' + photo['id'])
