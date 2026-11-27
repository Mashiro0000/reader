import type { CapacitorConfig } from "@capacitor/cli";

// Android app: Capacitor puts the static build (out/) inside a native app shell.
const config: CapacitorConfig = {
  appId: "app.reader.mobile",
  appName: "Reader",
  webDir: "out",
  plugins: {
    // Dark status-bar icons, readable on the app's white top bar even when the phone is in dark mode.
    SystemBars: { style: "LIGHT" },
  },
};

export default config;
