import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import "./globals.css";
import "./shell.css";

export const metadata: Metadata = {
  title: "レジ現金・釣銭の点検ノート",
  description: "開店前と閉店後のレジ現金を点検し、過不足と釣銭の補充額を確認するノート。",
};

export const viewport: Viewport = {
  themeColor: "#432b43",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
