"""Original local vector artwork for BazarDam tool shortcuts."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/'assets/art'
ROOT.mkdir(parents=True,exist_ok=True)
pieces={
'basket': '<path d="M13 29h38l-5 21H18z" fill="#d7a75d"/><path d="M21 29q11-26 22 0M26 34l2 12m11-12-2 12M20 39h25" fill="none"/><path d="M24 25q-5-14 6-13l5 13m0-2q8-16 13-7l-5 11" fill="#88a258"/>',
'area':'<path d="M13 20l13-7 12 7 13-7v32l-13 6-12-6-13 6z" fill="#e5c18a"/><path d="M26 13v32m12-25v31" fill="none"/><path d="M32 13c-7 0-12 5-12 12 0 10 12 18 12 18s12-8 12-18c0-7-5-12-12-12z" fill="#b74825"/><circle cx="32" cy="25" r="4" fill="#fff5df"/>',
'compare':'<path d="M12 29h40v23H12z" fill="#eed6a8"/><path d="M10 28l6-15h32l6 15z" fill="#b74825"/><path d="M21 14l-3 14m14-14v14m11-14 3 14" stroke="#fff4dc" stroke-width="5"/><path d="M23 51V36h18v15" fill="#588477"/>',
'budget':'<rect x="15" y="10" width="34" height="44" rx="6" fill="#52736e"/><rect x="21" y="16" width="22" height="11" rx="2" fill="#e6e8c7"/><path d="M23 35h4m10 0h4M23 45h4m10 0h4" stroke="#fbefda" stroke-width="4"/>',
'recipe':'<path d="M14 30h36l-5 20H19z" fill="#b96d43"/><path d="M10 33h6m32 0h6M15 30h34" fill="none"/><path d="M28 24q-5-6 0-12m10 12q-5-6 0-12" stroke="#7c8f57" fill="none"/><path d="M22 36h20" stroke="#e9ca99"/>',
'offers':'<path d="M15 17h20l18 18-18 18-24-24z" fill="#b74825"/><circle cx="23" cy="24" r="4" fill="#f9eacb"/><path d="M27 36l13-9" stroke="#fdf3df"/><circle cx="28" cy="28" r="2" fill="#fdf3df" stroke="none"/><circle cx="39" cy="38" r="2" fill="#fdf3df" stroke="none"/>',
'share':'<rect x="13" y="13" width="38" height="38" rx="5" fill="#e2c28a"/><circle cx="24" cy="24" r="5" fill="#d89c49"/><path d="M15 45l13-14 8 7 8-12 6 19z" fill="#658b57"/><path d="M22 52h20" fill="none"/>',
}
for k,body in pieces.items():
    svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="17" fill="#f6ead1"/><g stroke="#414839" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+body+'</g></svg>'
    (ROOT/f'tool-{k}.svg').write_text(svg)
