#!/usr/bin/env python3
"""Deploy BazarDam static site to Vercel project bazardam via connector CLI."""
import subprocess, json, hashlib, base64, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = pathlib.Path(__file__).resolve().parent.parent
TEAM = "team_rPb0iCjhFDXaL2y7e7dxCznK"
INCLUDE_DIRS = ["css", "js", "item", "weekly", "ajker-bazar-dam", "assets"]
INCLUDE_FILES = ["index.html", "manifest.webmanifest", "sw.js", "robots.txt", "sitemap.xml", "vercel.json", "README.md"]
def call(name, args):
    r = subprocess.run(["/opt/hatch/bin/vercel", "call-tool", "--name", name,
                        "--arguments-json", json.dumps(args)], capture_output=True, text=True)
    if r.returncode != 0:
        print("FAIL", name, r.stdout[:500], r.stderr[:300]); sys.exit(1)
    return json.loads(r.stdout)
files = [ROOT/f for f in INCLUDE_FILES if (ROOT/f).exists()]
for d in INCLUDE_DIRS:
    files += sorted(p for p in (ROOT/d).rglob("*") if p.is_file())
def upload(p):
    data = p.read_bytes(); sha = hashlib.sha1(data).hexdigest()
    call("upload_file", {"teamId": TEAM, "xVercelDigest": sha, "contentLength": len(data),
                         "requestBody": base64.b64encode(data).decode()})
    return {"file": str(p.relative_to(ROOT)), "sha": sha, "size": len(data)}
seen = {}
def upload_once(p):
    data = p.read_bytes()
    sha = hashlib.sha1(data).hexdigest()
    if len(data) > 90000:
        # Too large to pass as a CLI argument: compress webp in memory
        # (repo file untouched) so its sha exists in Vercel storage.
        if p.suffix.lower() == ".webp":
            import io
            from PIL import Image
            img = Image.open(io.BytesIO(data)).convert("RGB")
            if img.width > 1200: img = img.resize((1200, round(img.height*1200/img.width)))
            for q in (72, 60, 48, 36):
                buf = io.BytesIO(); img.save(buf, "WEBP", quality=q)
                if buf.tell() <= 55000: break
            data = buf.getvalue(); sha = hashlib.sha1(data).hexdigest()
            if sha in seen:
                return {"file": str(p.relative_to(ROOT)), "sha": sha, "size": len(data)}
            seen[sha] = True
            call("upload_file", {"teamId": TEAM, "xVercelDigest": sha,
                                 "contentLength": len(data),
                                 "requestBody": base64.b64encode(data).decode()})
            return {"file": str(p.relative_to(ROOT)), "sha": sha, "size": len(data)}
        return {"file": str(p.relative_to(ROOT)), "sha": sha, "size": len(data)}
    if sha in seen:
        return {"file": str(p.relative_to(ROOT)), "sha": sha, "size": p.stat().st_size}
    seen[sha] = True
    return upload(p)
with ThreadPoolExecutor(max_workers=4) as ex:
    refs = list(ex.map(upload_once, files))
print(f"uploaded {len(refs)} files")
out = call("create_deployment", {"teamId": TEAM, "forceNew": "1", "requestBody": {
    "name": "bazardam", "project": "bazardam", "target": "production", "files": refs,
    "projectSettings": {"framework": None}}})
print(json.dumps(out)[:2000])
