from dataclasses import replace
from datetime import timedelta
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.auth import require_auth
from backend.app.database import Base, get_db
from backend.app.models import FundFavorite
from backend.app.routers.api import router
from backend.app.stocks import trade_plan
from backend.app.stocks.simulator_quotes import Quote
from backend.tests.test_holding_analysis import NOW, market

TODAY = NOW.date().isoformat()
PRIOR = (NOW.date() - timedelta(days=1)).isoformat()
CANDIDATE = {"code": "000001", "symbol": "sz000001", "name": "买入测试股", "historical_as_of": PRIOR,
             "price": 12.0, "watch_low": 11.55, "watch_high": 12.0, "invalidation_price": 11.4,
             "strategy_labels": ["趋势回调"]}
QUOTE = Quote("买入测试股", NOW - timedelta(seconds=6), 1169, 1168, 300, 1170, 300, 15000, "00", 1200)


class TradePlanTests(unittest.TestCase):
    def test_entry_requires_a_current_book_inside_valid_price_levels(self):
        plan = trade_plan._entry(CANDIDATE, 11.6, 20, PRIOR)
        self.assertEqual((plan["watch_low"], plan["limit_price"], plan["lot_value"]), (11.6, 12, 1200))
        cases = [(QUOTE, True, True, "in_range"), (QUOTE, False, True, "reference"), (QUOTE, True, False, "reference"),
                 (replace(QUOTE, ask=0, ask_size=0), True, True, "waiting"),
                 (replace(QUOTE, at=NOW - timedelta(minutes=3)), True, True, "waiting"),
                 (replace(QUOTE, prev_close=1100), True, True, "waiting"), (replace(QUOTE, ask=1250), True, True, "waiting"),
                 (replace(QUOTE, last=1140, ask=1141, bid=1140), True, True, "invalid")]
        for quote, current, live, status in cases:
            with self.subTest(quote=quote, current=current, live=live):
                self.assertEqual(trade_plan._entry_status(plan, quote, NOW, current, live)[0], status)
        self.assertIsNone(trade_plan._entry(dict(CANDIDATE, code="300001", symbol="sz300001"), 0, 50, PRIOR))

    def test_plan_is_private_and_uses_existing_position_rules(self):
        engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        with Session(engine) as db:
            db.add_all([
                FundFavorite(user_id=1, code="0.000823", secid="0.000823", name="超声电子", asset_type="stock", shares=100, cost_price=10, added_at=NOW),
                FundFavorite(user_id=1, code="000823", name="同号基金", asset_type="fund", shares=1000, cost_price=1, added_at=NOW),
                FundFavorite(user_id=2, code="0.000001", secid="0.000001", name="别的账号持仓", asset_type="stock", shares=200, cost_price=15, added_at=NOW),
            ])
            db.commit()
        app = FastAPI()
        app.include_router(router, prefix="/api")

        def session():
            with Session(engine) as db:
                yield db

        def active_user():
            return SimpleNamespace(id=1)

        app.dependency_overrides[get_db] = session
        path = "/api/stocks/trade-plan"
        held = dict(CANDIDATE, code="000823", symbol="sz000823", name="超声电子")
        snapshot = {"trade_date": PRIOR, "complete": True, "close_ready": True, "running": False, "items": [CANDIDATE, held]}
        with TestClient(app) as client, patch.object(trade_plan, "get_signals", return_value=snapshot) as signals, \
                patch.object(trade_plan, "now_local", return_value=NOW), \
                patch.object(trade_plan, "fetch_market_trade_date", return_value=TODAY), \
                patch.object(trade_plan.research, "history", return_value=[(PRIOR, 4000)]), \
                patch.object(trade_plan, "fetch", return_value={"sz000001": QUOTE}) as quotes, \
                patch.object(trade_plan.single_stock, "load_market", return_value=market()) as holding_data:
            self.assertEqual(client.get(path).status_code, 401)
            app.dependency_overrides[require_auth] = active_user
            response = client.get(path)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["cache-control"], "no-store")
            result = response.json()
            self.assertEqual([(row["code"], row["status"]) for row in result["buys"]], [("000001", "in_range")])
            self.assertEqual([row["code"] for row in result["exits"]], ["000823"])
            holding = result["exits"][0]["details"]
            self.assertEqual(holding["plan"]["stop"]["price"], 10.50)
            self.assertEqual(holding["plan"]["take_profit"]["price"], 12.30)
            signals.assert_called_once_with(mode="close", boards=["主板"], price_min=0, price_max=50, for_portfolio=True)
            quotes.assert_called_once_with(["sz000001"])
            holding_data.assert_called_once_with("000823", include_financial=False)


if __name__ == "__main__":
    unittest.main()
