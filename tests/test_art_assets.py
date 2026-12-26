"""Regression check: every item has a valid distinct asset; all SW files exist."""
import hashlib, json, re, unittest, xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class HeritageAssets(unittest.TestCase):
    def test_catalog_assets(self):
        items=json.loads((ROOT/'data/prices.json').read_text())['items']
        self.assertEqual(len({i['slug'] for i in items}),len(items))
        hashes=set()
        for item in items:
            p=ROOT/'assets/items'/f"{item['slug']}.svg"
            self.assertTrue(p.is_file(),item['slug'])
            ET.parse(p)
            h=hashlib.sha256(p.read_bytes()).hexdigest()
            self.assertNotIn(h,hashes,item['slug'])
            hashes.add(h)
    def test_cached_asset_paths(self):
        sw=(ROOT/'sw.js').read_text()
        paths=json.loads(re.search(r'\bP=(\[.*?\]);',sw).group(1))
        for name in paths:
            p=ROOT/name.lstrip('/')
            if p.is_dir():p=p/'index.html'
            self.assertTrue(p.is_file(),name)
        for name in ('hero-market','sidebar-woman','basket','product-rice','product-onion','product-potato','product-eggs','product-chicken','product-oil'):
            self.assertIn(f'/assets/art/{name}.webp',paths)
if __name__=='__main__':unittest.main()
