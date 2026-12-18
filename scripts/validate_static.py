"""Run with python3 scripts/validate_static.py; no dependencies required."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGES = [ROOT / 'index.html', ROOT / 'about.html', *sorted((ROOT / 'projects').glob('*.html'))]

class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.elements = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        self.elements.append((tag, dict(attrs)))

    handle_startendtag = handle_starttag

def validate():
    errors = []
    references = 0
    documents = {p: Document(p.read_text()) for p in PAGES}
    for path, document in documents.items():
        label = str(path.relative_to(ROOT))
        ids = Counter(a['id'] for _, a in document.elements if 'id' in a)
        for value, count in ids.items():
            if count > 1:
                errors.append(f'{label}: duplicate ID {value}')
        assert sum(tag == 'h1' for tag, _ in document.elements) == 1, label + ': expected one h1'
        for shared in ('designer.css', 'designer.js'):
            assert sum(a.get('src', a.get('href', '')).endswith(shared) for _, a in document.elements) == 1, label + ': missing/duplicate ' + shared
        for tag, attrs in document.elements:
            if tag == 'img' and not all(attrs.get(key) for key in ('alt', 'width', 'height')):
                errors.append(f'{label}: image missing alt or dimensions')
            if 'style' in attrs or any(key.startswith('on') for key in attrs):
                errors.append(f'{label}: inline CSS/JS')
            for key in ('src', 'href'):
                if key not in attrs:
                    continue
                url = urlsplit(attrs[key])
                if url.scheme or url.netloc:
                    continue
                references += 1
                target = (path.parent / unquote(url.path)).resolve() if url.path else path
                if not target.is_file():
                    errors.append(f'{label}: missing {attrs[key]}')
                if url.fragment and target in documents:
                    target_ids = [a.get('id') for _, a in documents[target].elements]
                    if unquote(url.fragment) not in target_ids:
                        errors.append(f'{label}: missing fragment {attrs[key]}')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'PASS: {len(PAGES)} pages, {references} local references, image dimensions/alt text, unique IDs, heading and shared asset checks.')

if __name__ == '__main__':
    validate()
