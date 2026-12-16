"""Portable checks for the reviewed import and non-destructive website watermark."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unittest

from portfolio_public import public_files

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / 'assets/portfolio.json').read_text())
SELECTION = json.loads((ROOT / 'partials/photo-imports/bcc-20261216.json').read_text())


class Frames(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack, self.unmarked, self.viewer = [], [], False

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        in_frame = any('photo-frame' in node.split() for node in self.stack)
        if tag == 'img':
            if attributes.get('src', '').startswith('./assets/photographs/') and not in_frame:
                self.unmarked.append(attributes['src'])
            if attributes.get('id') == 'lightbox-image':
                self.viewer = in_frame
        if tag not in {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}:
            self.stack.append(attributes.get('class', ''))

    def handle_endtag(self, tag):
        if self.stack:
            self.stack.pop()


class ImportTests(unittest.TestCase):
    def test_existing_entries_retained(self):
        before = set(json.loads((ROOT / 'tests/fixtures/pre-bcc-ids.json').read_text()))
        added = {entry['id'] for entry in SELECTION['entries'] if entry['action'] == 'add'}
        current = {photo['id'] for photo in CATALOG}
        all_additions = {entry['id'] for path in (ROOT / 'partials/photo-imports').glob('*.json')
                         for entry in json.loads(path.read_text())['entries'] if entry['action'] == 'add'}
        self.assertEqual(current, before | all_additions)
        self.assertEqual(len(CATALOG), len(current))
        self.assertEqual(len(added), 6)

    def test_replacements_keep_one_entry(self):
        refreshes = [entry for entry in SELECTION['entries'] if entry['action'] == 'refresh']
        self.assertEqual(len(refreshes), 8)
        for entry in SELECTION['entries']:
            matches = [photo for photo in CATALOG if photo['id'] == entry['id']]
            self.assertEqual(len(matches), 1)
            self.assertEqual(matches[0]['source_sha256'], entry['sha256'])
        self.assertEqual(len({entry['sha256'] for entry in SELECTION['entries']}), 14)

    def test_sambar_is_deer_not_antelope(self):
        sambar = next(photo for photo in CATALOG if photo['id'] == 'sambar-in-the-woodland')
        self.assertEqual(sambar['primary_category'], 'deer')
        self.assertEqual(sambar['main_category'], 'wildlife')
        self.assertNotIn('antelopes', sambar['categories'])

    def test_unique_size_limited_public_derivatives(self):
        images = [photo[key] for photo in CATALOG for key in ('thumb', 'medium', 'full')]
        self.assertEqual(len(images), len(set(images)))
        for name in images:
            self.assertLessEqual((ROOT / name).stat().st_size, 5 * 1024**2)

    def test_every_website_photo_and_viewer_has_a_watermark_frame(self):
        for page in ['index.html', 'portfolio.html', 'birds.html', 'bandhavgarh.html', 'contact.html']:
            parser = Frames()
            parser.feed((ROOT / page).read_text())
            self.assertEqual(parser.unmarked, [], page)
            self.assertTrue(parser.viewer, page)

    def test_transparent_watermark_is_public_half_opaque_and_one_third_size(self):
        name = 'assets/brand/pc-photography-watermark.png'
        self.assertIn(name, public_files())
        png = (ROOT / name).read_bytes()
        self.assertEqual(png[:8], b'\x89PNG\r\n\x1a\n')
        self.assertEqual(png[25], 6, 'Watermark must retain its RGBA alpha channel')
        rule = re.search(r'\.photo-frame::after\{([^}]+)\}', (ROOT / 'styles.css').read_text()).group(1)
        self.assertIn('opacity:.5;', rule)
        self.assertIn('width:calc(16% / 3);', rule)
        self.assertIn('min-width:calc(32px / 3);', rule)
        self.assertIn('max-width:calc(140px / 3);', rule)
        self.assertIn('right:2.5%;', rule)
        self.assertIn('bottom:2.5%;', rule)

    def test_existing_marks_are_not_duplicated(self):
        assignments = json.loads((ROOT / 'partials/watermark-assignments.json').read_text())
        for photo in CATALOG:
            self.assertEqual(photo['has_embedded_watermark'], assignments[photo['id']])
        self.assertEqual(sum(assignments.values()), 28)
        self.assertTrue(assignments['kingfishers-pause'])
        self.assertTrue(assignments['the-long-tailed-lookout'])
        self.assertFalse(assignments['jackals-together'])
        self.assertIn('.photo-frame--embedded::after{content:none;display:none}', (ROOT / 'styles.css').read_text())
        self.assertIn("item.dataset.embeddedWatermark === 'true'", (ROOT / 'site.js').read_text())

    def test_portraits_are_three_unique_reviewed_people_photographs(self):
        selection = json.loads((ROOT / 'partials/photo-imports/faces-20261216.json').read_text())
        portraits = [photo for photo in CATALOG if photo['main_category'] == 'portrait']
        self.assertEqual({photo['id'] for photo in portraits}, {entry['id'] for entry in selection['entries']})
        self.assertEqual(len(portraits), 3)
        self.assertEqual(len({photo['source_sha256'] for photo in portraits}), 3)
        self.assertEqual(len(selection['omitted']), 2)
        for photo in portraits:
            self.assertEqual(photo['categories'], ['portrait'])
            self.assertTrue(photo['has_embedded_watermark'])
        self.assertFalse({entry['sha256'] for entry in selection['omitted']} & {photo.get('source_sha256') for photo in CATALOG})

    def test_squirrel_is_unique_wildlife_with_its_existing_logo(self):
        selection = json.loads((ROOT / 'partials/photo-imports/squirrel-20261216.json').read_text())
        entry = selection['entries'][0]
        matches = [photo for photo in CATALOG if photo.get('source_sha256') == entry['sha256']]
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0]['categories'], ['squirrels', 'animals', 'wildlife'])
        self.assertTrue(matches[0]['has_embedded_watermark'])

    def test_vanvihar_adds_one_view_without_reimporting_existing_photos(self):
        selection = json.loads((ROOT / 'partials/photo-imports/vanvihar-20261216.json').read_text())
        self.assertEqual(len(selection['entries']), 1)
        self.assertEqual(len(selection['omitted']), 5)
        by_id = {photo['id']: photo for photo in CATALOG}
        added = by_id[selection['entries'][0]['id']]
        self.assertEqual(added['categories'], ['birds'])
        self.assertTrue(added['has_embedded_watermark'])
        self.assertEqual(sum(photo.get('source_sha256') == added['source_sha256'] for photo in CATALOG), 1)
        for row in selection['omitted']:
            if row.get('existing_id'):
                self.assertEqual(by_id[row['existing_id']]['main_category'], 'birds')


if __name__ == '__main__':
    unittest.main()
