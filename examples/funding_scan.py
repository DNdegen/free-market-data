# Top funding rates on Hyperliquid (all perps, one call). No packages, no API keys.
import json
import urllib.request

req = urllib.request.Request(
    "https://api.hyperliquid.xyz/info",
    data=json.dumps({"type": "metaAndAssetCtxs"}).encode(),
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req, timeout=10) as r:
    meta, ctxs = json.load(r)

rows = [(u["name"], float(c["funding"]), float(c["openInterest"]) * float(c["markPx"]))
        for u, c in zip(meta["universe"], ctxs) if c.get("funding") is not None]
rows = [r for r in rows if r[2] > 1_000_000]  # skip tiny markets (< $1M open interest)

print("highest funding (longs pay):")
for name, f, oi in sorted(rows, key=lambda r: -r[1])[:5]:
    print(f"  {name:<8} {f*100:+.4f}%/h   OI ${oi:,.0f}")
print("lowest funding (shorts pay):")
for name, f, oi in sorted(rows, key=lambda r: r[1])[:5]:
    print(f"  {name:<8} {f*100:+.4f}%/h   OI ${oi:,.0f}")
