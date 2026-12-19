# S&P 500 (ES), Nasdaq (NQ) and crude oil (CL) futures from CME, delayed data.
# pip install yfinance   (unofficial Yahoo Finance wrapper, no API key)
import yfinance as yf

for ticker in ["ES=F", "NQ=F", "CL=F"]:
    df = yf.download(ticker, period="1mo", interval="1d", progress=False)
    close = df["Close"].squeeze()
    change = (close.iloc[-1] / close.iloc[0] - 1) * 100
    print(f"{ticker:<6} last {close.iloc[-1]:,.2f}   1 month {change:+.2f}%")
