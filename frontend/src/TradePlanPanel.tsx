import { useEffect, useState } from "react";
import { Alert, Badge, Button, Group, Paper, SegmentedControl, SimpleGrid, Skeleton, Stack, Text } from "@mantine/core";
import { IconRefresh } from "@tabler/icons-react";
import { api } from "./api";
import type { StockTradePlan, TradePlanBuy, TradePlanExit } from "./types";

const money = new Intl.NumberFormat("zh-CN", { style: "currency", currency: "CNY" });
const shares = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 4 });
const buyLabels = { in_range: "观察区内", waiting: "等待核实", invalid: "触及失效价", reference: "价格参考" };
const exitLabels = { stop_hit: "触及止损参考", target_hit: "触及止盈参考", between: "未触及参考线", reference: "价格参考" };

function clock(date: string | null) {
  return date?.replace("T", " ").slice(0, 19) ?? "—";
}

function amount(value: number) {
  return (value > 0 ? "+" : "") + money.format(value);
}

function PlanValue({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div><Text size="xs" c="dimmed">{label}</Text><Text size="sm" fw={600}>{value}</Text>
    {note ? <Text size="xs" c="dimmed">{note}</Text> : null}</div>;
}

function BuyCard({ plan }: { plan: TradePlanBuy }) {
  return <Paper className="day-card" p="sm"><Stack gap="xs">
    <Group justify="space-between" gap="xs">
      <Text fw={600}>{plan.name} · {plan.code}</Text>
      <Badge color={plan.status === "invalid" ? "orange" : plan.status === "in_range" ? "blue" : "gray"}>{buyLabels[plan.status]}</Badge>
    </Group>
    <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
      <PlanValue label="回踩观察区" value={`${plan.watch_low.toFixed(2)}～${plan.limit_price.toFixed(2)} 元`} />
      <PlanValue label="买入参考限价" value={money.format(plan.limit_price)} note={`100 股参考 ${money.format(plan.lot_value)}`} />
      <PlanValue label="失效参考" value={`≤ ${money.format(plan.invalidation)}`} />
      <PlanValue label="卖一报价" value={plan.ask === null ? "—" : money.format(plan.ask)} note={plan.quote_at ? clock(plan.quote_at) : undefined} />
    </SimpleGrid>
    <Text size="xs">{plan.note}</Text>
    <Text size="xs" c="dimmed">{[...plan.strategy_labels, `基准收盘价 ${money.format(plan.close_price)}`].join(" · ")}</Text>
    {plan.factor_note ? <Text size="xs" c="yellow">{plan.factor_note}</Text> : null}
  </Stack></Paper>;
}

function ExitCard({ plan }: { plan: TradePlanExit }) {
  const data = plan.details;
  return <Paper className="day-card" p="sm"><Stack gap="xs">
    <Group justify="space-between" gap="xs">
      <Text fw={600}>{data?.name ?? plan.name} · {plan.code}</Text>
      {data ? <Badge color={data.signal === "stop_hit" ? "orange" : data.signal === "target_hit" ? "teal" : "gray"}>{exitLabels[data.signal]}</Badge> : null}
    </Group>
    {data ? <>
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
        <PlanValue label="记录股数 / 每股成本" value={`${shares.format(data.shares)} 股`} note={money.format(data.cost_price)} />
        <PlanValue label="参考现价 / 浮动盈亏" value={data.price === null ? "—" : money.format(data.price)}
          note={data.pnl ? amount(data.pnl.pnl) : undefined} />
        <PlanValue label="止损触发参考" value={`≤ ${money.format(data.plan.stop.price)}`} note={`按参考价估算 ${amount(data.plan.stop.pnl)}`} />
        <PlanValue label="止盈触发参考" value={`≥ ${money.format(data.plan.take_profit.price)}`} note={`按参考价估算 ${amount(data.plan.take_profit.pnl)}`} />
      </SimpleGrid>
      <Text size="xs">{data.signal_note}</Text>
      <Text size="xs" c="dimmed">{[data.price_source, clock(data.quote_at ?? data.price_date), data.basis_date ? `日线截至 ${data.basis_date}` : "成本基线"].filter(Boolean).join(" · ")}</Text>
      {data.visible_buy_shares !== null && data.visible_buy_shares < data.shares ? <Text size="xs" c="yellow">
        买一可见 {shares.format(data.visible_buy_shares)} 股，少于记录的持仓。
      </Text> : null}
    </> : <Text size="xs" c="yellow">{plan.issue}</Text>}
  </Stack></Paper>;
}

export function TradePlanPanel() {
  const [data, setData] = useState<StockTradePlan | null>(null);
  const [section, setSection] = useState("buy");
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api.stockTradePlan(controller.signal).then((next) => {
      if (!controller.signal.aborted) setData(next);
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "交易计划读取失败。");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  return <Paper className="glass" p="md"><Stack gap="sm">
    <Group justify="space-between">
      <div><Text fw={700}>交易计划</Text><Text size="xs" c="dimmed">在券商核对后手动提交委托</Text></div>
      <Button size="xs" variant="default" loading={loading} onClick={() => setRevision((value) => value + 1)}
        leftSection={<IconRefresh size={14} aria-hidden="true" />}>刷新计划</Button>
    </Group>
    {data ? <Text size="xs" c="dimmed">计划更新于 {clock(data.generated_at)}</Text> : null}
    {error ? <Alert color="red" py="xs">{error}</Alert> : null}
    {!data && loading ? <Skeleton height={100} /> : null}
    {data ? <>
      <SegmentedControl fullWidth aria-label="交易计划类型" value={section} onChange={setSection}
        data={[{ value: "buy", label: `买入观察 · ${data.buys.length}` }, { value: "exit", label: `持仓退出 · ${data.exits.length}` }]} />
      {section === "buy" ? <>
        <Text size="xs" c="dimmed">沪深主板 · {data.price_min.toFixed(2)} 元～{data.price_max === null ? "不限" : money.format(data.price_max)} · 收盘候选 {data.signal_date ?? "待生成"}</Text>
        {data.generating ? <Text size="xs" c="dimmed">正在准备收盘候选，稍后刷新计划。</Text> : null}
        {data.signal_date && data.latest_close && data.signal_date !== data.latest_close ? <Alert color="yellow" py="xs">
          最近应使用 {data.latest_close} 的收盘候选，以下为历史参考。
        </Alert> : null}
        {!data.buys.length ? <Text size="sm" c="dimmed">{data.signal_date ? "本期没有符合条件的新增主板候选。" : "交易日 15:30 后准备完整收盘候选。"}</Text> :
          data.buys.map((plan) => <BuyCard key={plan.symbol} plan={plan} />)}
      </> : <>
        <Text size="xs" c="dimmed">来自「基金估值」已记录的股票持仓。盈亏未扣交易费用，可卖数量以券商为准。</Text>
        {data.exits.length ? data.exits.map((plan) => <ExitCard key={plan.secid ?? plan.code} plan={plan} />) :
          <Text size="sm" c="dimmed">在「基金估值」保存股票的股数和成本价后，即可查看退出参考。</Text>}
      </>}
    </> : null}
  </Stack></Paper>;
}
