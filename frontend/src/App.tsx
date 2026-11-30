import { useCallback, useEffect, useState } from "react";
import { ActionIcon, Box, Button, Center, Group, Loader, SegmentedControl, Stack, Tabs, Text, Title, Tooltip } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Capacitor } from "@capacitor/core";
import { IconBuildingBank, IconCalendarEvent, IconChartLine, IconLogout, IconRobot, IconWallet } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { api } from "./api";
import { UNAUTHORIZED_EVENT, getToken } from "./auth";
import { FundsPanel } from "./FundsPanel";
import { MainboardPanel } from "./MainboardPanel";
import { SignalsPanel } from "./SignalsPanel";
import { StockSimulatorPanel } from "./StockSimulatorPanel";
import { TradePlanPanel } from "./TradePlanPanel";
import { MiscPanel } from "./MiscPanel";
import { InstallHint } from "./InstallHint";
import { LoginScreen } from "./LoginScreen";
import { AISettingsPage } from "./AISettingsPage";

export default function App() {
  const isNarrow = useMediaQuery("(max-width: 52em)") ?? true;
  const isMobile = Capacitor.isNativePlatform() || isNarrow;
  // checking: 本地有令牌，正在问后端还有效没
  const [state, setState] = useState<"checking" | "in" | "out">(getToken() ? "checking" : "out");
  const [activeTab, setActiveTab] = useState<string | null>("funds");
  const [tradingTab, setTradingTab] = useState("paper");
  const [showAISettings, setShowAISettings] = useState(false);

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
      <Group className="app-header" justify="space-between" align="center" mb={isMobile ? 12 : 24} wrap="nowrap">
        <div style={{ minWidth: 0 }}>
          {isMobile ? null : (
            <Text className="eyebrow" mb={4}>
              Fund Estimate
            </Text>
          )}
          <Title order={1} className="brand">
            MYGOLD
          </Title>
          <Text c="dimmed" size={isMobile ? "xs" : "sm"} mt={4}>
            基金实时估值 · 可买主板三月均价
          </Text>
        </div>
        <Group gap="xs" wrap="nowrap">
          <Button size="compact-sm" variant="subtle" onClick={() => {
            setShowAISettings(true);
            window.scrollTo({ top: 0 });
          }}>AI 配置</Button>
          <Tooltip label="退出登录">
            <ActionIcon
              variant="default"
              size={40}
              radius="xl"
              aria-label="退出登录"
              onClick={() => {
                api.logout();
                setShowAISettings(false);
                setState("out");
              }}
            >
              <IconLogout size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      <div className="app-main">
        <Stack gap="sm">
          <InstallHint />
          {showAISettings ? <AISettingsPage onBack={() => {
            setShowAISettings(false);
            window.scrollTo({ top: 0 });
          }} /> : <Tabs
            value={activeTab}
            onChange={(value) => {
              setActiveTab(value);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
            className="feature-tabs"
            keepMounted={false}
            variant="none"
          >
            <Tabs.Panel value="funds" pt="sm">
              <FundsPanel />
            </Tabs.Panel>
            <Tabs.Panel value="mainboard" pt="sm">
              <MainboardPanel />
            </Tabs.Panel>
            <Tabs.Panel value="signals" pt="sm">
              <SignalsPanel />
            </Tabs.Panel>
            <Tabs.Panel value="simulator" pt="sm">
              <Stack gap="sm">
                <SegmentedControl fullWidth aria-label="自动量化方式" value={tradingTab} onChange={setTradingTab}
                  data={[{ value: "paper", label: "模拟盘" }, { value: "plan", label: "交易计划" }]} />
                {tradingTab === "plan" ? <TradePlanPanel /> : <StockSimulatorPanel />}
              </Stack>
            </Tabs.Panel>
            <Tabs.Panel value="misc" pt="sm">
              <MiscPanel />
            </Tabs.Panel>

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
            </Tabs.List>
          </Tabs>}
        </Stack>
      </div>
    </Box>
  );
}
