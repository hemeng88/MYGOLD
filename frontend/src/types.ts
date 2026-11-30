export interface FundHoldingItem {
  secid: string;
  code: string;
  name: string | null;
  market: string | null;
  weight_pct: number;
  rank: number | null;
  price: number | null;
  change_pct: number | null;
  contrib_pct: number | null;
  quoted: boolean;
}

export interface FundItem {
  asset_type: "fund" | "stock";
  code: string;
  name: string;
  fund_type: string | null;
  nav: number | null;
  nav_date: string | null;
  nav_chg_pct: number | null;
  is_cash_fund: boolean;
  yield_10k: number | null;
  shares: number | null;
  cost_price: number | null;
  cost: number | null;
  nav_value: number | null;
  estimate_value: number | null;
  today_pnl: number | null;
  total_pnl: number | null;
  total_pnl_pct: number | null;
  holdings_count: number;
  quoted_count: number;
  disclosed_pct: number | null;
  covered_pct: number | null;
  estimate_pct: number | null;
  conservative_pct: number | null;
  estimate_nav: number | null;
  report_date: string | null;
  report_label: string | null;
  report_age_days: number | null;
  stale: boolean;
  // 最新净值已把报价那个交易日算进去，此时不给估算，避免同一段行情算两遍
  settled: boolean;
  confidence: "high" | "medium" | "low";
  lead_name: string | null;
  lead_contrib_pct: number | null;
  drag_name: string | null;
  drag_contrib_pct: number | null;
  as_of: string | null;
  ready: boolean;
  message: string | null;
}

export interface FundList {
  session: string;
  items: FundItem[];
}

export interface FundDetail {
  ready: boolean;
  message: string | null;
  session: string | null;
  fund: FundItem | null;
  holdings: FundHoldingItem[];
}

export interface FundFavorite {
  code: string;
  name: string;
  fund_type: string | null;
  shares: number | null;
  cost_price: number | null;
  added_at: string;
  asset_type: "fund" | "stock";
  secid: string | null;
  market: string | null;
}

export interface FundSearchItem {
  code: string;
  name: string;
  fund_type: string | null;
  nav: number | null;
  nav_date: string | null;
  favorited: boolean;
  asset_type: "fund" | "stock";
  secid: string | null;
  market: string | null;
}

export interface FundRefreshResult {
  ok: boolean;
  holdings: number;
  navs: number;
  quotes: number;
  message: string;
}


export interface LoginResult {
  token: string;
  username: string;
}

export interface Me {
  username: string;
}


export interface MainboardSearchItem {
  code: string;
  name: string;
  secid: string;
  board: string;
  eligible: boolean;
  reason: string | null;
}

export interface MainboardItem {
  code: string;
  name: string;
  secid: string;
  last: number | null;
  change_pct: number | null;
  avg3m: number | null;
  avg: number | null;
  vs_avg_pct: number | null;
  period_change_pct: number | null;
  period_high: number | null;
  period_low: number | null;
  lot_cost: number | null;
  bars: number | null;
  window_start: string | null;
  window_end: string | null;
}

export type MainboardPeriod = "1m" | "3m" | "6m" | "ytd" | "1y";

export interface MainboardPoint {
  d: string;
  c: number;
}

export interface MainboardIndexTrend {
  symbol: string;
  name: string;
  last: number | null;
  change_pct: number | null;
  series: MainboardPoint[];
}

export interface MainboardPeriodStat {
  value: MainboardPeriod;
  label: string;
  avg: number | null;
  change_pct: number | null;
  vs_avg_pct: number | null;
}

export interface MainboardDetail {
  code: string;
  name: string;
  board: string;
  eligible: boolean;
  block_reason: string | null;
  period: MainboardPeriod;
  period_label: string;
  last: number | null;
  change_pct: number | null;
  price_date: string | null;
  price_is_stale: boolean;
  lot_cost: number | null;
  avg: number | null;
  high: number | null;
  low: number | null;
  vs_avg_pct: number | null;
  period_change_pct: number | null;
  window_start: string | null;
  window_end: string | null;
  series: MainboardPoint[];
  indexes: MainboardIndexTrend[];
  periods: MainboardPeriodStat[];
}

export interface MainboardBlockedItem {
  code: string;
  name: string;
  reason: string;
}

export interface MainboardList {
  session: string;
  ready: boolean;
  period: MainboardPeriod;
  period_label: string;
  periods: { value: MainboardPeriod; label: string }[];
  as_of: string | null;
  main_est: number;
  cyb: number;
  kcb: number;
  hs300: number;
  eligible: number;
  blocked: number;
  usable: number;
  below: number;
  mean_vs: number | null;
  expensive_lots: number;
  window_start: string | null;
  window_end: string | null;
  quotes_at: string | null;
  klines_at: string | null;
  items: MainboardItem[];
  blocked_items: MainboardBlockedItem[];
  message: string | null;
}

export interface MainboardRefreshResult {
  ok: boolean;
  quotes: number;
  klines: number;
  hs300: number;
  message: string;
}

export type CountdownKind = "once" | "monthly" | "holiday";
export type CountdownStatus = "upcoming" | "today" | "past";

export interface CountdownItem {
  id: number;
  title: string;
  kind: CountdownKind;
  date: string | null;
  day: number | null;
  hour: number | null;
  minute: number | null;
  builtin: boolean;
  rule_label: string;
  next_date: string;
  next_ts: number;
  status: CountdownStatus;
  remaining_seconds: number;
  elapsed_days: number | null;
}

export interface CountdownPayload {
  title: string;
  kind: CountdownKind;
  date: string | null;
  day: number | null;
  hour: number | null;
  minute: number | null;
}

export type LiquidityBand = "high" | "upper_mid" | "mid";

export interface StockSignal {
  liquidity_band?: LiquidityBand;
  close_history?: {
    appearances: number;
    consecutive_archives: number;
    records: { trade_date: string; price: number | null; change_pct: number | null;
               amount: number | null; turnover_pct: number | null; strategies: string[] }[];
  };
  technical_priority_eligible?: boolean;
  factors?: {
    passed: boolean;
    blockers: string[];
    fundamentals: {
      status: string; label: string; reasons: string[]; source: string;
      report_date?: string; notice_date?: string;
      revenue_yoy_pct?: number | null; profit_yoy_pct?: number | null;
      net_profit?: number | null; roe_pct?: number | null;
    };
    industry: {
      status: string; label: string; name?: string | null;
      method: string; sample_count?: number; member_count?: number; coverage_pct?: number;
      change_pct: number | null; relative_pct: number | null;
      as_of: string | null; reason: string; source: string;
    };
  };
  strategies?: string[];
  strategy_labels?: string[];
  historical_as_of?: string;
  signal_close?: number;
  ma20_gap_pct?: number;
  return5_pct?: number;
  return10_pct?: number;
  ma20?: number;
  ma60?: number;
  vol20_pct?: number;
  validation?: string[];
  priority_eligible?: boolean;
  code: string;
  name: string;
  board: string;
  price: number;
  change_pct: number;
  amount: number;
  turnover_pct: number;
  watch_low: number;
  watch_high: number;
  breakout_price: number;
  invalidation_price: number;
  quote_time: string | null;
  reason: string;
  status: string;
}

export interface StockSignals {
  snapshot_id?: string;
  price_min?: number;
  price_max?: number | null;
  adaptive_applied?: boolean;
  parameter_evaluation?: {
    status: string; active: boolean; forward_days: number; required_forward_days: number;
    history_days?: number; note: string; reason?: string;
    strategies: { key: string; label: string; passed: boolean; tested_variants: number;
      selected: { parameter: { max_extension: number | null; require_index_up: boolean }; train: EventMetrics; validation: EventMetrics; holdout: EventMetrics } }[];
  };
  history_context?: {
    status: string; archive_days: number; dates: string[]; as_of?: string | null;
    source?: string; note: string;
  };
  mode?: "intraday" | "close";
  close_ready?: boolean;
  can_generate_close?: boolean;
  close_notice?: string | null;
  factor_context?: {
    checked: number; passed: number; priority_count: number; note: string;
    market: {
      status: string; label: string; reason: string; source: string;
      advance_pct: number | null; mean_change_pct: number | null; stock_count: number;
      trade_date: string | null; index_as_of: string | null;
      index_close: number | null; ma20: number | null; ma60: number | null;
    };
  };
  allowed_boards: string[];
  eligible?: number;
  research?: StockResearch;
  paper?: { recorded: number; completed: number; pending: number; avg_net_pct: number | null; note: string };
  ai: StockAI;
  ai_results: StockAIProfileResult[];
  running: boolean;
  fetched_at: string | null;
  trade_date: string | null;
  scanned: number;
  expected: number;
  progress: number;
  complete: boolean;
  items: StockSignal[];
  errors: string[];
  boards: Record<string, number>;
  matched: number;
  session: string;
  source: string;
  engine: string;
  rules: string[];
  refresh_seconds: number;
  stale: boolean;
  market_date_current: boolean;
}

export interface StockAIComment {
  code: string;
  view: "优先观察" | "等待确认" | "暂不考虑" | "止损关注" | "止盈关注" | "继续观察" | "等待核实";
  reason: string;
  risk: string;
  trigger: "回踩观察" | "突破观察" | "止损参考" | "止盈参考" | "等待";
}

export interface EventMetrics {
  trades: number;
  win_pct: number | null;
  avg_net_pct: number | null;
  worst_trade_pct: number | null;
  double_cost_pct: number | null;
  avg_excess_pct: number | null;
  benchmark_trades: number;
}

export interface StockResearch {
  version: string;
  sample_requested: number;
  sample_usable: number;
  sample_bands?: Partial<Record<LiquidityBand, number>>;
  candidate_bands?: Partial<Record<LiquidityBand, number>>;
  close_pending?: number;
  history_failed: number;
  history_insufficient: number;
  split_date: string | null;
  history_start: string | null;
  history_end: string | null;
  benchmark_available: boolean;
  holding_comparison?: { missing_windows: number; periods: (EventMetrics & { hold_days: number })[] } | null;
  assumptions: string[];
  strategies: { key: string; label: string; rule: string; current_matches: number; train: EventMetrics; test: EventMetrics; status: string }[];
}

export interface StockPortfolioConfig {
  starting_cash: number;
  max_positions: number;
  max_position_pct: number;
  commission_pct: number;
  min_commission: number;
  slippage_pct: number;
}

export type StockSimStrategy = "trend" | "pullback" | "low_vol";
export type StockSimPeriod = "7" | "30" | "90" | "all";

export interface StockSimConfig extends StockPortfolioConfig {
  strategies: StockSimStrategy[];
  price_min: number;
  price_max: number | null;
  hold_days: number;
  stop_loss_pct: number;
  take_profit_pct: number;
  max_drawdown_pct: number;
  require_factors: boolean;
}

export interface StockSimAccount {
  running: boolean;
  config: StockSimConfig;
  created_at: string;
  checked_at: string | null;
  entry_day: string | null;
  message: string | null;
  cash: number;
  equity: number;
  market_value: number;
  return_pct: number;
  max_drawdown_pct: number;
}

export interface StockSimPosition {
  symbol: string;
  code: string;
  name: string;
  shares: number;
  avg_cost: number;
  price: number;
  market_value: number;
  pnl: number;
  marked_at: string;
  opened_at: string;
  exit_reason: string | null;
}

export interface StockSimTrade {
  id: number;
  code: string;
  name: string;
  side: "buy" | "sell";
  shares: number;
  price: number;
  fees: number;
  realized: number | null;
  reason: string;
  signal_day: string | null;
  filled_at: string;
  quoted_at: string;
}

export type StockSimView = { account: null } | {
  account: StockSimAccount;
  positions: StockSimPosition[];
  curve: { date: string; equity: number; stale_positions: number; final_mark: boolean }[];
  trades: StockSimTrade[];
  period: {
    base_equity: number;
    trade_count: number;
    fees: number;
    realized: number;
    return_pct: number | null;
    max_drawdown_pct: number | null;
    benchmark_pct: number | null;
  };
};

export interface StockPortfolioResult {
  start_date: string;
  end_date: string;
  sample_size: number;
  data_symbols: number;
  sessions: number;
  starting_cash: number;
  end_equity: number;
  return_pct: number;
  benchmark_pct: number;
  max_drawdown_pct: number;
  closed_trades: number;
  win_pct: number | null;
  open_positions: number;
  cost_total: number;
  skipped: { no_buy_fill: number; outside_price_range: number; insufficient_budget: number; position_limit: number; delayed_exit_days: number };
  curve: { date: string; equity: number }[];
}

export type StockPortfolioJob = { status: "idle" } | {
  status: "running" | "complete" | "error";
  id: string;
  config: StockPortfolioConfig;
  price_min: number;
  price_max: number | null;
  result?: StockPortfolioResult;
  error?: string;
};

export interface StockAI {
  provider_label?: string;
  configured: boolean;
  model: string;
  status: "idle" | "running" | "ready" | "failed" | "waiting" | "unconfigured" | "previous";
  snapshot_at: string | null;
  reviewed_codes?: string[];
  archived?: boolean;
  analyzed_at: string | null;
  summary: string | null;
  items: StockAIComment[];
  error: string | null;
}

export interface StockAICardReview extends StockAIComment {
  snapshot_at: string | null;
  analyzed_at: string | null;
  previous: boolean;
  archived?: boolean;
}

export interface StockAIProfileResult extends StockAI {
  profile_id: string;
  name: string;
  request_error?: string;
  card_reviews?: Record<string, StockAICardReview>;
}

export interface SingleStockReview {
  code: string;
  secid: string;
  name: string;
  board: string;
  price: number | null;
  quote_at: string | null;
  price_date: string | null;
  price_source: string;
  session: string;
  snapshot_id: string;
  fetched_at: string;
  decision: "符合条件，可考虑买入" | "等待确认" | "暂不买入";
  decision_reason: string;
  strategy_labels: string[];
  plan: { entry_low: number; entry_high: number; target: number; stop: number;
    reward_risk: number; as_of: string; method: string } | null;
  can_analyze: boolean;
  analysis_issue: string | null;
  ai: StockAI;
  ai_results: StockAIProfileResult[];
}

export interface HoldingPriceReference {
  price: number;
  pnl: number;
  pnl_pct: number;
}

export interface HoldingAnalysis {
  code: string;
  secid: string;
  name: string;
  shares: number;
  cost_price: number;
  price: number | null;
  price_date: string | null;
  price_source: string | null;
  quote_at: string | null;
  basis_date: string | null;
  current: boolean;
  visible_buy_shares: number | null;
  signal: "stop_hit" | "target_hit" | "between" | "reference";
  signal_note: string;
  pnl: HoldingPriceReference | null;
  plan: { stop: HoldingPriceReference; take_profit: HoldingPriceReference; atr14: number | null; recent_high: number | null;
    cost_loss_pct: number; cost_profit_pct: number; atr_multiple: number | null };
  snapshot_id: string;
  can_analyze: boolean;
  analysis_issue: string | null;
  ai_results: StockAIProfileResult[];
}

export interface TradePlanBuy {
  code: string;
  symbol: string;
  name: string;
  close_price: number;
  watch_low: number;
  limit_price: number;
  invalidation: number;
  lot_value: number;
  strategy_labels: string[];
  factor_note: string;
  status: "reference" | "waiting" | "invalid" | "in_range";
  note: string;
  ask: number | null;
  quote_at: string | null;
}

export interface TradePlanExit {
  code: string;
  secid: string | null;
  name: string;
  details: Omit<HoldingAnalysis, "snapshot_id" | "can_analyze" | "analysis_issue" | "ai_results"> | null;
  issue: string | null;
}

export interface StockTradePlan {
  generated_at: string;
  signal_date: string | null;
  latest_close: string | null;
  price_min: number;
  price_max: number | null;
  generating: boolean;
  buys: TradePlanBuy[];
  exits: TradePlanExit[];
}

export interface AIProviderPreset {
  id: string;
  label: string;
  default_model: string;
  base_url: string;
  json_mode: string;
  token_field: string;
}

export interface AIProfile {
  id: string;
  name: string;
  provider: string;
  provider_label: string;
  base_url: string;
  json_mode: string;
  token_field: string;
  configured: boolean;
  model: string;
  source: "account" | "server" | "disabled" | "none";
  updated_at: string | null;
  error: string | null;
}

export interface AIProfileSettings {
  providers: AIProviderPreset[];
  profiles: AIProfile[];
}

export interface AIProfileInput {
  name?: string;
  api_key: string | null;
  model: string;
  provider: string;
  base_url: string;
  json_mode: string;
  token_field: string;
}
