"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";

const destinations: { href: string; icon: IconName; label: string; shortLabel: string }[] = [
  { href: "/", icon: "home", label: "今日の点検", shortLabel: "今日" },
  { href: "/checks", icon: "checks", label: "点検一覧", shortLabel: "点検" },
  { href: "/registers", icon: "register", label: "レジ管理", shortLabel: "レジ" },
  { href: "/gaps", icon: "gaps", label: "過不足・補充", shortLabel: "過不足" },
  { href: "/backup", icon: "backup", label: "バックアップ", shortLabel: "保存" },
  { href: "/about", icon: "about", label: "このデモについて", shortLabel: "情報" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data, storageState, saveError } = useApp();

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        本文へ移動
      </a>
      <header className="app-header">
        <div className="header-inner">
          <Link className="brand" href="/">
            <span className="brand-icon">
              <Icon name="register" size={25} />
            </span>
            <span className="brand-name">レジ現金・釣銭の点検ノート</span>
          </Link>
          <span className="shop-name">{data?.storeName ?? ""}</span>
        </div>
      </header>
      <nav className="app-nav" aria-label="メインナビゲーション">
        <div className="nav-inner">
          {destinations.map(({ href, icon, label, shortLabel }) => {
            const selected = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
            return (
              <Link
                key={href}
                href={href}
                className="nav-link"
                aria-current={selected ? "page" : undefined}
                aria-label={label}
              >
                <Icon name={icon} size={19} />
                <span className="nav-long">{label}</span>
                <span className="nav-short">{shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <main className="main-content" id="main-content">
        {storageState === "invalid" && (
          <p className="notice danger" role="alert">
            保存データの形式に問題があります。元のデータを保持しています。
            <Link href="/backup">バックアップ画面</Link>から復元できます。
          </p>
        )}
        {storageState === "unavailable" && (
          <p className="notice danger" role="alert">
            ブラウザの保存領域を利用できません。保存設定をご確認ください。
          </p>
        )}
        {saveError && (
          <p className="notice danger" role="alert">
            {saveError}
          </p>
        )}
        {!data && pathname !== "/about" && (
          <p className="muted" role="status">
            点検ノートを読み込んでいます…
          </p>
        )}
        {children}
      </main>
      <footer className="app-footer">
        <span>デモ用の架空データです</span>
        <span>
          <Icon name="lock" size={15} /> このブラウザに保存
        </span>
      </footer>
    </div>
  );
}
