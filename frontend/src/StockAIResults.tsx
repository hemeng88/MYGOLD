import { useState } from "react";
import { Badge, Button, Checkbox, Group, Paper, SimpleGrid, Stack, Text } from "@mantine/core";
import type { StockAIComment, StockAIProfileResult } from "./types";

export function useAISelection(results: StockAIProfileResult[]) {
  const [choices, setChoices] = useState<string[] | null>(null);
  const available = results.filter((row) => row.configured);
  const ids = choices === null ? available.slice(0, 1).map((row) => row.profile_id)
    : choices.filter((id) => available.some((row) => row.profile_id === id));
  return {
    ids, setChoices, available,
    selected: ids.flatMap((id) => available.filter((row) => row.profile_id === id)),
  };
}

export function AIModelPicker({ models, value, onChange, disabled, onConfigure }: {
  models: StockAIProfileResult[];
  value: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  onConfigure: () => void;
}) {
  const settings = <Button size="xs" variant="subtle" className="ai-config-link" onClick={onConfigure}>打开 AI 配置</Button>;
  if (!models.length) return <Stack gap={2} align="start">
    <Text size="xs" c="dimmed">添加 API Key 后即可分析。</Text>{settings}
  </Stack>;
  const availableCount = models.filter((row) => row.configured).length;
  return <Checkbox.Group size="xs" label={`本次分析模型（已选 ${value.length} / ${availableCount} 个可用）`}
    value={value} onChange={onChange}>
    <Stack gap={6} mt={4}>
      {models.map((row) => <Checkbox className="ai-model-option" key={row.profile_id} value={row.profile_id}
        disabled={disabled || !row.configured || (value.length >= 32 && !value.includes(row.profile_id))}
        label={`${row.name} · ${row.model}${row.configured ? "" : " · 需要更新 Key"}`} />)}
    </Stack>
    {availableCount < 2 ? settings : null}
  </Checkbox.Group>;
}

function dateLabel(value: string | null) {
  return value?.replace("T", " ").slice(0, 19) || "时间未知";
}

export function StockAIResults({ results, code, priceCondition }: {
  results: StockAIProfileResult[];
  code: string;
  priceCondition?: (trigger: StockAIComment["trigger"]) => string;
}) {
  const rows = results.flatMap((state) => {
    const item = (state.status === "ready" || state.status === "previous")
      ? state.items.find((comment) => comment.code === code) : undefined;
    const comment = state.card_reviews?.[code] ?? (item ? { ...item, previous: state.status === "previous",
      snapshot_at: state.snapshot_at, analyzed_at: state.analyzed_at, archived: state.archived } : undefined);
    const coversStock = state.reviewed_codes?.includes(code);
    const running = coversStock && state.status === "running";
    const error = coversStock && state.status === "failed" ? state.error : null;
    return comment || running || error ? [{ state, comment, running, error }] : [];
  });
  if (!rows.length) return null;
  return <SimpleGrid cols={{ base: 1, sm: Math.min(rows.length, 2) }} spacing="xs" mt="xs" aria-label="按模型查看股票点评">
    {rows.map(({ state, comment, running, error }) => <Paper key={state.profile_id} p="xs" className="stat-tile" withBorder>
      <Stack gap={4}>
        <Group gap="xs">
          <Text size="sm" fw={600}>{state.name}</Text><Text size="xs" c="dimmed">{state.model}</Text>
          {running ? <Badge size="xs" color="yellow">分析中</Badge> : null}
        </Group>
        {comment ? <>
          <Group gap="xs">
            <Badge size="xs" color={comment.view === "止损关注" ? "orange" : comment.view === "止盈关注" || comment.view === "优先观察" ? "teal" : "gray"}>{comment.view}</Badge>
            <Text size="xs">{comment.trigger}</Text>
          </Group>
          <Text size="sm">{comment.reason}</Text>
          <Text size="xs" c="yellow">风险 · {comment.risk}</Text>
          {comment.previous ? <Text size="xs" c="dimmed">历史点评 · 行情 {dateLabel(comment.snapshot_at)}</Text>
            : <Text size="xs" c="dimmed">{priceCondition?.(comment.trigger) || `分析于 ${dateLabel(comment.analyzed_at)}`}</Text>}
          {comment.archived === false ? <Text size="xs" c="yellow">本次点评保存失败。</Text> : null}
        </> : null}
        {error ? <Text size="xs" c="red">{error}</Text> : null}
      </Stack>
    </Paper>)}
  </SimpleGrid>;
}
