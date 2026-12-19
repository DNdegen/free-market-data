# BTC price from 3 exchanges. Python 3, no packages, no API keys.
import json
import urllib.request

UA = {"User-Agent": "free-market-data (github.com/DNdegen/free-market-data)"}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=10) as r:
        return json.load(r)

prices = {
    "Coinbase": float(get("https://api.exchange.coinbase.com/products/BTC-USD/ticker")["price"]),
    "Kraken": float(get("https://api.kraken.com/0/public/Ticker?pair=XBTUSD")["result"]["XXBTZUSD"]["c"][0]),
    "OKX": float(get("https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT")["data"][0]["last"]),
}
for name, p in prices.items():
    print(f"{name:<10} ${p:,.2f}")
print(f"spread     ${max(prices.values()) - min(prices.values()):,.2f}")
