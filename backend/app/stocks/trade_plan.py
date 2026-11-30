"""供用户核对的沪深主板买入与已记录持仓退出计划。"""
from concurrent.futures import ThreadPoolExecutor
from datetime import time
from decimal import InvalidOperation
import logging

from ..funds.favorites import list_favorites
from ..funds.sources import fetch_market_trade_date
from ..timeutil import now_local
from . import holding_analysis, research, simulator, single_stock, universe
from .preferences import load_prices
from .signals import get_signals
from .simulator_quotes import BENCHMARK, cents, fetch

logger = logging.getLogger(__name__)


def _latest_close(market_day, moment):
    today = moment.date().isoformat()
    if market_day != today or moment.time() >= time(15, 30):
        return market_day
    try:
        bars = research.history(BENCHMARK)
    except Exception:
        logger.warning("交易计划无法核实最近完成的交易日")
        return None
    return max((day for day, _ in bars if day < today), default=None)


def _entry(item, price_min, price_max, day):
    code, symbol = item.get("code"), item.get("symbol")
    if not isinstance(code, str) or not isinstance(symbol, str) or not symbol.startswith(("sh", "sz")):
        return None
    if (universe.board_of(code) != "主板" or universe.sina_symbol(code) != symbol or not item.get("name")
            or universe.is_st(item["name"]) or item.get("historical_as_of", day) != day):
        return None
    try:
        close = cents(item["price"])
        low = max(cents(item["watch_low"]), cents(price_min))
        high = cents(item["watch_high"])
        invalidation = cents(item["invalidation_price"])
        if price_max is not None:
            high = min(high, cents(price_max))
    except (KeyError, InvalidOperation, ValueError, OverflowError):
        return None
    if not 0 < low <= high <= close or not 0 < invalidation < high:
        return None
    return {"code": code, "symbol": symbol, "name": item["name"], "close_price": close / 100,
            "watch_low": low / 100, "limit_price": high / 100, "invalidation": invalidation / 100,
            "lot_value": high * simulator.LOT_SIZE / 100, "strategy_labels": item.get("strategy_labels") or [],
            "factor_note": "、".join((item.get("factors") or {}).get("blockers") or [])}


def _entry_status(entry, quote, moment, fresh_pool, live):
    if not fresh_pool:
        return "reference", "收盘候选日期待确认，本组价位仅供回顾。"
    if not live:
        return "reference", "连续竞价期间刷新，核对卖一是否进入观察区。"
    if not simulator._fresh(quote, moment) or quote.status != "00" or universe.is_st(quote.name):
        return "waiting", "缺少有效盘中报价，或股票交易状态待确认。"
    if quote.prev_close <= 0 or abs(quote.prev_close - cents(entry["close_price"])) > 1:
        return "waiting", "昨收与收盘候选口径不一致，需核实除权或行情。"
    if quote.last <= cents(entry["invalidation"]):
        return "invalid", "刷新时最新价已触及失效价。"
    if quote.ask <= 0 or quote.ask_size < simulator.LOT_SIZE or quote.bid > quote.ask:
        return "waiting", "当前有效卖盘不足一手，等待核实。"
    if quote.ask > cents(entry["limit_price"]):
        return "waiting", "刷新时卖一高于参考限价，等待回踩。"
    if quote.ask < cents(entry["watch_low"]) or quote.last < cents(entry["watch_low"]):
        return "waiting", "刷新时报价低于观察区，等待价格重新稳定。"
    return "in_range", "刷新时卖一在观察区内，可到券商核对。"


def _exit(row):
    label = {"code": (row.secid or row.code).split(".")[-1], "name": row.name, "secid": row.secid}
    try:
        position = holding_analysis.position_values(row)
        market = single_stock.load_market(position["code"], include_financial=False)
        details, _ = holding_analysis.holding_reference(position, market)
        return {**label, "details": details, "issue": None}
    except (ValueError, LookupError) as exc:
        return {**label, "details": None, "issue": str(exc)}


def view(db, user_id):
    low, high = load_prices(db, user_id)
    rows = [row for row in list_favorites(db, user_id) if row.asset_type == "stock" and (row.shares or row.cost_price)]
    held = {row.secid for row in rows if row.shares and row.shares > 0}
    snapshot = get_signals(mode="close", boards=["主板"], price_min=low, price_max=high, for_portfolio=True)
    signal_day = snapshot["trade_date"] if snapshot.get("complete") and snapshot.get("close_ready") else None
    buys = []
    if signal_day:
        for item in snapshot.get("items", []):
            entry = _entry(item, low, high, signal_day)
            if entry and universe.secid_of(entry["code"]) not in held:
                buys.append(entry)
    market_day = fetch_market_trade_date() if buys else None
    latest_close = _latest_close(market_day, now_local()) if market_day else None
    with ThreadPoolExecutor(max_workers=4) as pool:
        exits = pool.map(_exit, rows)
        quotes = fetch([item["symbol"] for item in buys]) if buys and signal_day == latest_close else {}
        exits = list(exits)
    moment = now_local()
    live = market_day == moment.date().isoformat() and simulator._trading(moment)
    for item in buys:
        quote = quotes.get(item["symbol"])
        status, note = _entry_status(item, quote, moment, signal_day == latest_close, live)
        item.update(status=status, note=note, ask=quote.ask / 100 if quote and quote.ask > 0 else None,
                    quote_at=quote.at.isoformat() if quote else None)
    return {"generated_at": moment.isoformat(), "signal_date": signal_day, "latest_close": latest_close,
            "price_min": low, "price_max": high, "generating": snapshot["running"], "buys": buys, "exits": exits}
