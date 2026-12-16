"""Regression checks for the five main genres and their nested subjects."""
import copy
import json
import unittest
from collections import Counter
from pathlib import Path
from portfolio_categories import MAIN_CATEGORIES, normalize_catalog, validate_catalog

ROOT = Path(__file__).resolve().parents[1]


class CategoryTests(unittest.TestCase):
    def setUp(self):
        self.catalog = json.loads((ROOT / 'assets/portfolio.json').read_text())

    def test_exactly_five_main_categories(self):
        self.assertEqual(MAIN_CATEGORIES, ['wildlife', 'birds', 'landscape', 'architecture', 'portrait'])

    def test_main_category_counts(self):
        self.assertEqual(Counter(p['main_category'] for p in self.catalog), {'wildlife': 24, 'birds': 28, 'architecture': 12, 'portrait': 3})
        self.assertEqual(len(self.catalog), 67)

    def test_one_main_category_per_photo(self):
        for photo in self.catalog:
            self.assertEqual(len(set(photo['categories']) & set(MAIN_CATEGORIES)), 1)
            self.assertEqual(photo['categories'][-1], photo['main_category'])

    def test_birds_are_independent(self):
        for photo in self.catalog:
            if photo['main_category'] == 'birds':
                self.assertNotIn('wildlife', photo['categories'])

    def test_wildlife_subjects(self):
        self.assertEqual(Counter(p['primary_category'] for p in self.catalog if p['main_category'] == 'wildlife'), {'tigers': 17, 'leopards': 1, 'elephants': 1, 'small-cats': 1, 'jackals': 2, 'deer': 1, 'squirrels': 1})

    def test_portraits_and_landscapes_have_no_animal_photos(self):
        portraits = [p for p in self.catalog if p['main_category'] == 'portrait']
        self.assertEqual(len(portraits), 3)
        for photo in portraits:
            self.assertEqual(photo['categories'], ['portrait'])
        self.assertFalse(any('landscape' in p['categories'] for p in self.catalog))

    def test_old_tiger_tags_cannot_return(self):
        p = normalize_catalog([{'id': 'the-approach', 'categories': ['wildlife', 'portrait']}])[0]
        self.assertEqual(p['categories'], ['tigers', 'wildlife'])
        self.assertEqual(p['main_category'], 'wildlife')

    def test_sculpture_is_a_built_world_subcategory(self):
        p = normalize_catalog([{'id': 'kelpies-sculptures', 'categories': ['architecture']}])[0]
        self.assertEqual(p['categories'], ['art', 'architecture'])
        self.assertEqual(p['main_category'], 'architecture')

    def test_new_human_portrait(self):
        self.assertEqual(normalize_catalog([{'id': 'future-person', 'categories': ['portrait']}])[0]['main_category'], 'portrait')

    def test_new_scenic_landscape(self):
        self.assertEqual(normalize_catalog([{'id': 'future-mountains', 'categories': ['landscape']}])[0]['main_category'], 'landscape')

    def test_antelopes_are_reserved_under_wildlife(self):
        p = normalize_catalog([{'id': 'future-antelope', 'primary_category': 'antelopes'}])[0]
        self.assertEqual(p['categories'], ['antelopes', 'wildlife'])
        self.assertFalse(any(p['primary_category'] == 'antelopes' for p in self.catalog))

    def test_ambiguous_new_photos_need_review(self):
        with self.assertRaises(ValueError):
            normalize_catalog([{'id': 'unreviewed', 'categories': ['portrait', 'architecture']}])

    def test_no_photos_or_media_changed(self):
        before = json.loads((ROOT / 'tests/fixtures/portfolio-media-manifest.json').read_text())
        by_id = {p['id']: p for p in self.catalog}
        self.assertEqual(len(by_id), len(before))
        for photo in before:
            for key, value in photo.items():
                if key not in ('categories', 'primary_category', 'main_category'):
                    self.assertEqual(by_id[photo['id']][key], value)

    def test_normalization_is_idempotent(self):
        self.assertEqual(normalize_catalog(self.catalog), self.catalog)
        validate_catalog(self.catalog)

    def test_overlap_is_rejected(self):
        invalid = copy.deepcopy(self.catalog)
        invalid[0]['categories'].append('portrait')
        with self.assertRaises(ValueError):
            validate_catalog(invalid)


if __name__ == '__main__':
    unittest.main()
