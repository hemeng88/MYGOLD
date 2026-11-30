import { Capacitor } from "@capacitor/core";
import { Button, Paper, Text } from "@mantine/core";
import { useEffect, useState } from "react";

const KEY = "mygold-hide-install-hint";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in window.navigator && Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

export function InstallHint() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const mobile = window.matchMedia("(max-width: 52em)").matches;
    setShow(mobile && !isStandalone() && !localStorage.getItem(KEY));
  }, []);

  if (!show) return null;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  return (
    <Paper className="glass" p="sm" mt="sm">
      <Text size="sm" fw={600}>
        添加到主屏幕
      </Text>
      <Text size="xs" c="dimmed" mt={4}>
        {ios ? "在 Safari 打开分享菜单，选择「添加到主屏幕」。" : "在浏览器菜单选择「添加到主屏幕」或「安装应用」。"}
      </Text>
      <Button
        size="xs"
        variant="subtle"
        color="gold"
        mt={8}
        onClick={() => {
          localStorage.setItem(KEY, "1");
          setShow(false);
        }}
      >
        知道了
      </Button>
    </Paper>
  );
}
