"""Build the branded, five-category photographic portfolio from the reviewed catalog."""
import html
import json
from pathlib import Path
from portfolio_categories import DEFINITIONS, CATEGORIES, MAIN_CATEGORIES, normalize_catalog

ROOT = Path(__file__).resolve().parents[1]
DATA = normalize_catalog(json.loads((ROOT / 'assets/portfolio.json').read_text()))
BY_ID = {photo['id']: photo for photo in DATA}
BRAND = json.loads((ROOT / 'assets/brand.json').read_text())
VERSION = 'editorial-20261216'
e = html.escape
TAXONOMY_JSON = json.dumps(DEFINITIONS).replace('<', '\\u003c')
BRAND_JSON = json.dumps(BRAND).replace('<', '\\u003c')
EDITOR = (ROOT / 'partials/editor.html').read_text()
options = ['<option value="" disabled selected>Choose the main subject</option>']
for label, keys in [('Wildlife', ['wildlife'] + DEFINITIONS['wildlife_subjects']), ('Other subjects', ['birds', 'landscape', 'architecture', 'art', 'portrait'])]:
    options.append(f'<optgroup label="{label}">')
    options.extend(f'<option value="{key}">{e(CATEGORIES[key]["label"])}</option>' for key in keys)
    options.append('</optgroup>')
EDITOR = EDITOR.replace('<!-- portfolio-category-options -->', ''.join(options)).replace("value=\"Prashannajeet's Portfolio\"", 'value="Prashannajeet"').replace('hello@prashannajeetportfolio.com', BRAND['email'])


def count(key):
    return sum(key in photo['categories'] for photo in DATA)


def image(slug, hero=False, priority=False, sizes=None):
    photo = BY_ID[slug]
    key = 'medium' if hero else 'thumb'
    side = 1400 if hero else 720
    width = round(photo['width'] * min(1, side / max(photo['width'], photo['height'])))
    other = 'full' if hero else 'medium'
    other_side = 2560 if hero else 1400
    other_width = round(photo['width'] * min(1, other_side / max(photo['width'], photo['height'])))
    position = photo.get('position', '50% 50%')
    sizes = sizes or ('(min-width: 1000px) 52vw, 100vw' if hero else '(min-width: 1100px) 30vw, (min-width: 650px) 45vw, 90vw')
    mark_class = " photo-frame--embedded" if photo.get("has_embedded_watermark") else ""
    return f'<span class="photo-frame{mark_class}"><img draggable="false" src="{photo[key]}" srcset="{photo[key]} {width}w, {photo[other]} {other_width}w" sizes="{sizes}" data-full="{photo["full"]}" width="{photo["width"]}" height="{photo["height"]}" alt="{e(photo["alt"])}" style="object-position:{e(position)}" loading="{"eager" if priority else "lazy"}" fetchpriority="{"high" if priority else "auto"}" decoding="async" /></span>'


def photo(slug, featured=False):
    item = BY_ID[slug]
    main, primary = item['main_category'], item['primary_category']
    label = CATEGORIES[main]['label'] + (' / ' + CATEGORIES[primary]['label'] if main != primary else '')
    return f'''<figure class="gallery-item reveal" data-photo-id="{slug}" data-embedded-watermark="{str(item.get('has_embedded_watermark', False)).lower()}" data-categories="{' '.join(item['categories'])}" data-main-category="{main}" data-collection="{item['collection']}">{image(slug, sizes="44vw" if featured else None)}<figcaption><div><span class="photo-title">{e(item['title'])}</span><span class="photo-meta">{e(label)}</span></div><span class="photo-open" aria-hidden="true">View photograph</span></figcaption></figure>'''


def header(active):
    links = ''
    for key, file, label in [('home', 'index.html', 'Home'), ('portfolio', 'portfolio.html', 'Portfolio'), ('contact', 'contact.html', 'Contact Us')]:
        current = ' aria-current="page"' if active == key else ''
        links += f'<a href="./{file}"{current}>{label}</a>'
    return f'''<a class="skip-link" href="#main-content">Skip to content</a><header class="site-header"><a class="brand" href="./index.html" aria-label="{e(BRAND['name'])} home"><img class="brand-mark" src="./assets/brand/monogram.svg" width="46" height="46" alt="" /><span class="brand-wordmark"><span id="site-title">{e(BRAND['wordmark'])}</span><span class="brand-role">Photography</span></span></a><nav class="menu" aria-label="Main navigation">{links}</nav><span class="reading-progress" id="reading-progress" aria-hidden="true"></span></header>'''


def footer():
    return f'''<footer class="site-footer"><div class="footer-brand"><img src="./assets/brand/monogram.svg" width="52" height="52" alt="" /><div><a class="footer-name" href="./index.html">{e(BRAND['name'])}</a><p>The world, unhurried.</p></div></div><div class="footer-links"><a href="./portfolio.html">Explore the work</a><a href="mailto:{e(BRAND['email'])}">Email Prashannajeet</a><a href="#main-content">Back to top</a><button type="button" class="motion-toggle" id="motion-toggle" aria-pressed="false" hidden>Pause motion</button></div><p class="copyright">&copy; 2026 {e(BRAND['name'])}. All photographs reserved. Please request permission before copying or using images.</p><p class="footer-note">Wildlife &middot; Birds &middot; Landscape &middot; Architecture &middot; Portraits</p></footer><div class="photo-rights-notice" id="photo-rights-notice" role="status" aria-live="polite" hidden><p>Photographs &copy; {e(BRAND['name'])}. Please request permission for copies, prints or image use.</p></div>'''


def contact():
    return f'''<section class="contact content-width reveal" id="contact"><div><p class="eyebrow">A conversation starts here</p><h2 id="contact-heading">Let&rsquo;s make something worth keeping.</h2><p>Photography projects, prints and image enquiries.</p></div><div class="contact-action"><a id="contact-email" class="contact-address" href="mailto:{e(BRAND['email'])}">{e(BRAND['email'])}</a><p>A direct conversation. An individual perspective.</p></div></section>'''


def filter_button(key, label=None, level='sub', empty_aware=False):
    label = label or CATEGORIES[key]['label']
    extra = ' data-empty-aware="true"' if empty_aware else ''
    return f'<button type="button" class="filter-button {level}-filter" data-filter="{key}" data-level="{level}"{extra} aria-pressed="false"><span class="filter-label">{e(label)}</span><span class="filter-count" aria-hidden="true">{count(key)}</span></button>'


def filters():
    main = ''.join(filter_button(key, level='main') for key in MAIN_CATEGORIES)
    wildlife = filter_button('wildlife', 'All wildlife') + ''.join(filter_button(key, empty_aware=True) for key in DEFINITIONS['wildlife_subjects'])
    architecture = filter_button('architecture', 'All architecture') + filter_button('art', empty_aware=True)
    return f'''<div class="gallery-toolbar"><div class="main-category-row"><button type="button" class="filter-button all-filter is-active" data-filter="all" data-level="all" aria-pressed="true">All work<span class="filter-count" aria-hidden="true">{len(DATA)}</span></button><div class="main-categories" role="group" aria-label="Main categories">{main}</div></div><div class="subcategory-row" data-subcategory-for="wildlife" role="group" aria-label="Wildlife subcategories" hidden>{wildlife}</div><div class="subcategory-row" data-subcategory-for="architecture" role="group" aria-label="Architecture subcategories" hidden>{architecture}</div><div class="gallery-context"><p id="category-description" class="category-description">{e(DEFINITIONS['all']['description'])}</p><p class="gallery-count" id="gallery-count" aria-live="polite"></p></div></div>'''


def page(filename, title, active, content, description):
    document = f'''<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="description" content="{e(description)}" /><meta name="theme-color" content="#10364b" /><meta name="portfolio-release" content="{VERSION}" /><title>{e(title)} | {e(BRAND['name'])}</title><link rel="icon" type="image/svg+xml" href="./assets/brand/favicon.svg" /><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" /><link rel="stylesheet" href="./styles.css?v={VERSION}" /></head><body>{header(active)}<main id="main-content">{content}{EDITOR}</main>{footer()}<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Photograph viewer" aria-hidden="true" tabindex="-1"><div class="lightbox-top"><p>{e(BRAND['name'])}</p><p class="lightbox-position" id="lightbox-position" role="status" aria-live="polite"></p><button type="button" id="close-lightbox" aria-label="Close photograph viewer">Close <span aria-hidden="true">&times;</span></button></div><button type="button" class="lightbox-nav previous" id="previous-photo" aria-label="Previous photograph">Previous</button><figure class="lightbox-figure"><span class="photo-frame lightbox-photo-frame"><img draggable="false" alt="" id="lightbox-image" /></span><figcaption id="lightbox-caption" aria-live="polite"></figcaption></figure><button type="button" class="lightbox-nav next" id="next-photo" aria-label="Next photograph">Next</button><p class="lightbox-hint">Left and right keys to explore. Escape to close.</p></div><script type="application/json" id="category-definitions">{TAXONOMY_JSON}</script><script type="application/json" id="brand-definitions">{BRAND_JSON}</script><script src="./site.js?v={VERSION}"></script><script src="./gallery.js?v={VERSION}"></script><script src="./experience.js?v={VERSION}"></script></body></html>'''
    (ROOT / filename).write_text(document)


slides = [('the-approach', 'Wildlife', 'The approach'), ('kingfishers-pause', 'Birds', "Kingfisher's pause"), ('light-under-glass', 'Architecture', 'Light under glass')]
slide_markup = ''.join(f'<figure class="hero-slide {"is-active" if index == 0 else ""}" data-hero-slide="{index}" data-caption="{e(label + " / " + title)}" aria-hidden="{"false" if index == 0 else "true"}">{image(slug, True, index == 0)}</figure>' for index, (slug, label, title) in enumerate(slides))
slide_controls = ''.join(f'<button type="button" class="slide-dot {"is-active" if index == 0 else ""}" data-hero-index="{index}" aria-label="Show {e(label)} photograph" aria-pressed="{"true" if index == 0 else "false"}"><span></span></button>' for index, (_, label, _) in enumerate(slides))
hero = f'''<section class="hero"><div class="hero-copy"><p class="eyebrow hero-reveal">An individual perspective</p><h1 class="hero-reveal">The world,<br /><em>unhurried.</em></h1><p class="hero-description hero-reveal" id="site-intro">Wild encounters. Fleeting light. Places worth pausing for.</p><div class="actions hero-reveal"><a href="./portfolio.html" class="button primary">Explore the portfolio</a><a class="text-link" href="#about">Behind the photographs</a></div><div class="hero-signature hero-reveal"><span class="signature-line"></span><p>{e(BRAND['name'])}<span>Wildlife, birdlife &amp; a world beyond.</span></p></div></div><div class="hero-stage" aria-label="Featured photographs"><div class="stage-edition" aria-hidden="true"><span>Selected perspectives</span><span id="hero-position">01 / 03</span></div>{slide_markup}<div class="stage-footer"><p id="hero-caption">Wildlife / The approach</p><div class="slide-controls">{slide_controls}<button id="hero-pause" type="button" aria-label="Pause featured photographs">Pause</button></div></div></div></section><div class="hero-endnote content-width"><span>Wildlife. Birdlife. Built spaces. Human stories.</span><a href="#selected">Discover the selection <span aria-hidden="true">&darr;</span></a></div>'''
featured = ''.join(photo(slug, featured=True) for slug in ['face-to-face', 'bhopal-blue-arch', 'emerald-lookout', 'the-forest-path'])
category_covers = {'wildlife': 'face-to-face', 'birds': 'blue-on-the-wire', 'architecture': 'bhopal-blue-arch', 'portrait': 'quiet-expression-portrait'}
category_rows = ''
for index, key in enumerate(MAIN_CATEGORIES, 1):
    preview = image(category_covers[key], sizes='110px') if key in category_covers else '<span class="category-placeholder" aria-hidden="true">In focus,<br /><em>in time.</em></span>'
    category_rows += f'<a class="category-row reveal" href="./portfolio.html#{key}"><span class="category-number" aria-hidden="true">{index:02d}</span><span class="category-preview" aria-hidden="true">{preview}</span><span class="category-name">{e(CATEGORIES[key]["label"])}</span><span class="category-row-note">{str(count(key)) + " photographs" if count(key) else "A collection to come"}</span><span class="category-row-action">Explore <span aria-hidden="true">&nearr;</span></span></a>'

home = hero + f'''<section class="selected-section content-width" id="selected"><div class="section-heading reveal"><div><p class="eyebrow">01 / A considered selection</p><h2>Photographs to<br /><em>spend time with.</em></h2></div><a class="text-link" href="./portfolio.html">View all {len(DATA)} photographs</a></div><div class="portfolio-grid featured-grid">{featured}</div></section><section class="about-section content-width" id="about"><div class="about-mark reveal"><img src="./assets/brand/monogram.svg" width="120" height="120" alt="" /><p>The art of<br /><em>paying attention.</em></p></div><div class="about-copy reveal"><p class="eyebrow">02 / Behind the photographs</p><h2>A little patience.<br /><em>A different perspective.</em></h2><p>A personal collection of wildlife encounters, birdlife, built spaces and human stories, seen through Prashannajeet&rsquo;s lens. Each photograph has its own frame, and a little room to breathe.</p><a class="text-link" href="./portfolio.html#wildlife">Explore the wildlife collection</a></div></section><section class="collection-story content-width reveal"><div class="story-image">{image('between-the-trees', True)}</div><div class="story-copy"><p class="eyebrow">03 / Field collection / 2026</p><h2>Inside<br /><em>Bandhavgarh.</em></h2><p>The forest has its own pace. Close encounters, quiet pauses and life among the trees.</p><a class="button primary" href="./bandhavgarh.html">View the field collection</a></div></section><section class="collection-index content-width"><div class="section-heading reveal"><div><p class="eyebrow">04 / Five ways of seeing</p><h2>Follow your<br /><em>curiosity.</em></h2></div><p class="section-note">Wildlife subjects live inside Wildlife.<br />Birds have a collection of their own.</p></div><div class="category-index">{category_rows}</div></section>''' + contact()
page('index.html', 'The world, unhurried', 'home', home, 'Prashannajeet Photography. A personal collection of wildlife, birds, human portraits and architectural studies. Explore the photographs.')

portfolio = f'''<section class="page-intro content-width"><div><p class="eyebrow">The portfolio / {len(DATA)} photographs</p><h1>Explore<br /><em>the work.</em></h1></div><div class="page-intro-aside"><p>Five main categories. Individual perspectives. Choose a subject, then look a little closer.</p><a class="text-link" href="./bandhavgarh.html">From the field: Bandhavgarh 2026</a></div></section><section class="gallery-section content-width" id="portfolio">{filters()}<div class="portfolio-grid" id="portfolio-grid">{''.join(photo(item['id']) for item in DATA)}</div><p id="gallery-empty" class="gallery-empty" hidden></p></section>''' + contact()
page('portfolio.html', 'Portfolio', 'portfolio', portfolio, 'Explore Wildlife, Birds, Landscape, Architecture and Portraits. Animal groups are nested within Wildlife. Human portraits are people only.')


def album(filename, title, eyebrow, heading, description, cover, photos):
    body = f'''<section class="album-intro content-width"><div class="reveal"><a class="text-link" href="./portfolio.html">The portfolio / {e(title)}</a><p class="eyebrow">{e(eyebrow)}</p><h1>{heading}</h1><p>{e(description)}</p><a href="#collection" class="button primary">View the photographs</a></div><div class="album-cover reveal">{image(cover, True, True)}</div></section><section class="gallery-section content-width" id="collection"><div class="section-heading"><div><p class="eyebrow">{e(title)}</p><h2>A closer<br /><em>look.</em></h2></div><p>{len(photos)} selected photographs</p></div><div class="portfolio-grid" id="portfolio-grid">{''.join(photo(item['id']) for item in photos)}</div></section>''' + contact()
    page(filename, title, 'portfolio', body, description)


album('bandhavgarh.html', 'Bandhavgarh 2026', 'A field collection', 'The forest.<br />The stillness.<br /><em>Bandhavgarh.</em>', 'Wildlife encounters and birdlife from Bandhavgarh. A place and a time, with each photograph retaining its own subject category.', 'the-approach', [item for item in DATA if item['collection'] == 'bandhavgarh-2026'])
album('birds.html', 'Birds', 'A world on the wing', 'Small encounters.<br /><em>Extraordinary lives.</em>', 'Along the water, among the branches and against an open sky. Birdlife, in a collection of its own.', 'kingfishers-pause', sorted([item for item in DATA if item['main_category'] == 'birds'], key=lambda item: item.get('bird_order', 999)))
contact_page = f'''<section class="contact-page content-width"><div class="reveal"><p class="eyebrow">Contact us</p><h1>Every photograph<br />begins with<br /><em>a conversation.</em></h1><p>Have a photography project in mind, a print enquiry, or a photograph you would like to discuss?</p><a class="button primary" href="mailto:{e(BRAND['email'])}">Write to Prashannajeet</a><p class="contact-direct">{e(BRAND['email'])}</p></div><div class="contact-photo reveal">{image('white-on-still-water', True)}<p>White on still water / Birds</p></div></section>''' + contact()
page('contact.html', 'Contact Us', 'contact', contact_page, 'Contact Prashannajeet Photography at ' + BRAND['email'] + ' for photography projects, prints and image enquiries.')
(ROOT / 'template-demo/index.html').write_text('''<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prashannajeet Photography</title><meta http-equiv="refresh" content="0;url=../index.html"><script>location.replace('../index.html'+location.search+location.hash);</script></head><body><a href="../index.html">Open Prashannajeet Photography</a></body></html>''')
(ROOT / 'admin.html').write_text('''<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Editor | Prashannajeet Photography</title><meta http-equiv="refresh" content="0;url=./index.html#site-editor"><script>location.replace('./index.html#site-editor');</script></head><body><a href="./index.html#site-editor">Open the site editor</a></body></html>''')
print('Built branded Home, Portfolio, Birds, Bandhavgarh and Contact pages.')
