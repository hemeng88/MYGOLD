import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ActionIcon, Alert, Box, Button, Center, Group, Loader, SegmentedControl, Skeleton, Stack, Tabs, Text, Title, Tooltip } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Capacitor } from "@capacitor/core";
import { IconBuildingBank, IconCalendarEvent, IconChartLine, IconLogout, IconRobot, IconSettings, IconWallet } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { api } from "./api";
import { UNAUTHORIZED_EVENT, getToken } from "./auth";
import { FundsPanel } from "./FundsPanel";
import { InstallHint } from "./InstallHint";
import { LoginScreen } from "./LoginScreen";

const MainboardPanel = lazy(() => import("./MainboardPanel").then(({ MainboardPanel: panel }) => ({ default: panel })));
const SignalsPanel = lazy(() => import("./SignalsPanel").then(({ SignalsPanel: panel }) => ({ default: panel })));
const StockSimulatorPanel = lazy(() => import("./StockSimulatorPanel").then(({ StockSimulatorPanel: panel }) => ({ default: panel })));
const TradePlanPanel = lazy(() => import("./TradePlanPanel").then(({ TradePlanPanel: panel }) => ({ default: panel })));
const MiscPanel = lazy(() => import("./MiscPanel").then(({ MiscPanel: panel }) => ({ default: panel })));
const AISettingsPage = lazy(() => import("./AISettingsPage").then(({ AISettingsPage: panel }) => ({ default: panel })));

class PanelLoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <Alert color="red" mt="sm">
      页面加载失败。<Button variant="subtle" onClick={() => window.location.reload()}>重新加载应用</Button>
    </Alert>;
  }
}

export default function App() {
  const isNarrow = useMediaQuery("(max-width: 52em)") ?? true;
  const isMobile = Capacitor.isNativePlatform() || isNarrow;
  // checking: 本地有令牌，正在问后端还有效没
  const [state, setState] = useState<"checking" | "in" | "out">(getToken() ? "checking" : "out");
  const [activeTab, setActiveTab] = useState("funds");
  const [tradingTab, setTradingTab] = useState("paper");
  const previousTab = useRef("funds");

  function openTab(tab: string | null) {
    if (!tab || tab === activeTab) return;
    if (activeTab !== "ai") previousTab.current = activeTab;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const check = useCallback(async () => {
    if (!getToken()) {
      setState("out");
      return;
    }
    try {
      await api.me();
      setState("in");
    } catch (err) {
      // 401 时 api 层已经清掉令牌了。但连不上服务器也会走到这里，
      // 那种情况令牌还在，不该把人踢去登录页，否则断网就等于被登出。
      setState(getToken() ? "in" : "out");
      if (getToken()) {
        notifications.show({
          color: "yellow",
          title: "连不上服务器",
          message: err instanceof Error ? err.message : "稍后重试",
        });
      }
    }
  }, []);

  useEffect(() => {
    void check();
    // 任何接口拿到 401 都会派发这个事件，收到就立刻切回登录页
    const onUnauthorized = () => setState("out");
    // 加到主屏幕的用法常常是挂后台好几天再切回来，这时令牌可能已经过期，
    // 重新可见时复查一次，别等到下一次轮询才发现
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  if (state === "checking") {
    return (
      <Center style={{ minHeight: "60vh" }}>
        <Loader color="gold" />
      </Center>
    );
  }

  if (state === "out") {
    return <LoginScreen onDone={() => setState("in")} />;
  }

  return (
    <Box className={isMobile ? "app-shell app-shell-mobile" : "app-shell"}>
      <Group component="header" className="app-header" justify="space-between" align="center" wrap="nowrap">
        <div className="app-heading">
          {isMobile ? null : (
            <Text className="eyebrow" mb={4}>
              Fund Estimate
            </Text>
          )}
          <Title order={1} className="brand">
            MYGOLD
          </Title>
          {!isMobile ? <Text c="dimmed" size="sm" mt={4}>
            基金实时估值 · 可买主板三月均价
          </Text> : null}
        </div>
        <Group className="app-header-actions" gap="xs" wrap="nowrap">
          <Button className="app-ai-button" size="sm" variant={activeTab === "ai" ? "filled" : "light"}
            leftSection={<IconSettings size={17} aria-hidden="true" />} aria-pressed={activeTab === "ai"}
            onClick={() => openTab("ai")}>AI 配置</Button>
          <Tooltip label="退出登录">
            <ActionIcon
              variant="default"
              size={44}
              radius="xl"
              aria-label="退出登录"
              onClick={() => {
                api.logout();
                setActiveTab("funds");
                setState("out");
              }}
            >
              <IconLogout size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      <main className="app-main">
        <Stack gap="sm">
          <Tabs
            value={activeTab}
            onChange={openTab}
            className="feature-tabs"
            keepMounted={false}
            variant="none"
          >
            <Tabs.Panel value="funds" pt="sm">
              <FundsPanel onOpenAISettings={() => openTab("ai")} />
              <InstallHint />
            </Tabs.Panel>
            <PanelLoadBoundary key={activeTab}>
              <Suspense fallback={<Skeleton height={140} mt="sm" aria-label="页面加载中" />}>
                <Tabs.Panel value="mainboard" pt="sm"><MainboardPanel /></Tabs.Panel>
                <Tabs.Panel value="signals" pt="sm"><SignalsPanel onOpenAISettings={() => openTab("ai")} /></Tabs.Panel>
                <Tabs.Panel value="simulator" pt="sm">
                  <Stack gap="sm">
                    <SegmentedControl fullWidth aria-label="自动量化方式" value={tradingTab} onChange={setTradingTab}
                      data={[{ value: "paper", label: "模拟盘" }, { value: "plan", label: "交易计划" }]} />
                    <PanelLoadBoundary key={tradingTab}>
                      <Suspense fallback={<Skeleton height={140} aria-label="交易页面加载中" />}>
                        {tradingTab === "plan" ? <TradePlanPanel /> : <StockSimulatorPanel />}
                      </Suspense>
                    </PanelLoadBoundary>
                  </Stack>
                </Tabs.Panel>
                <Tabs.Panel value="misc" pt="sm"><MiscPanel /></Tabs.Panel>
                <Tabs.Panel value="ai" pt="sm"><AISettingsPage onBack={() => openTab(previousTab.current)} /></Tabs.Panel>
              </Suspense>
            </PanelLoadBoundary>

            <Tabs.List grow aria-label="选择功能">
              <Tabs.Tab value="funds" leftSection={<IconWallet size={16} />}>
                基金估值
              </Tabs.Tab>
              <Tabs.Tab value="mainboard" leftSection={<IconBuildingBank size={16} />}>
                主板
              </Tabs.Tab>
              <Tabs.Tab value="signals" leftSection={<IconChartLine size={16} />}>
                全 A 股
              </Tabs.Tab>
              <Tabs.Tab value="simulator" leftSection={<IconRobot size={16} />}>
                自动量化
              </Tabs.Tab>
              <Tabs.Tab value="misc" leftSection={<IconCalendarEvent size={16} />}>
                杂项
              </Tabs.Tab>
              <Tabs.Tab value="ai" leftSection={<IconSettings size={16} />}>
                AI 配置
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>
        </Stack>
      </main>
    </Box>
  );
}
