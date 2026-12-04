import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { siteConfig } from "@/lib/config";
import { getCurrentUser } from "@/lib/auth";
import { getSellerForUser } from "@/lib/sellers";
import { activeNews, headline, hotResults } from "@/lib/news";
import { ticker } from "@/lib/auctions";
import Ticker from "@/components/Ticker";
import Kawaraban from "@/components/Kawaraban";
import Broadcast from "@/components/Broadcast";
import Seal from "@/components/Seal";

export const metadata: Metadata = {
  title: { default: `${siteConfig.auctionName} | ${siteConfig.name}`, template: `%s | ${siteConfig.name}` },
  description: `${siteConfig.name}のくじとオークション「${siteConfig.auctionName}」。会員制のプライベートオークションです。`,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: siteConfig.auctionName, statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#06080F" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const isSeller = user ? !!getSellerForUser(user.id) : false;
  const alerts = activeNews("alert", 3);
  const broadcast = activeNews("broadcast", 1)[0];
  const news = activeNews("news", 10).map((n) => ({ id: n.id, title: n.title, body: n.body, image_url: n.image_url, created_at: n.created_at }));
  const results = hotResults(5).map((r) => ({ id: r.id, title: r.title, current_price: r.current_price, headline: headline(r) }));
  const tick = ticker().map((t) => ({ id: t.id, listing_id: t.listing_id, title: t.title, label: t.label, amount: t.amount, created_at: t.created_at }));
  return (
    <html lang="ja">
      <head>
        {/* 見本どおりの書体（明朝=Shippori Mincho・本文=Noto Sans JP）。読めない環境では端末の明朝・ゴシックに落ちる */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* App Router のルートレイアウトなので全ページに効く（ページ単位フォントの警告は当てはまらない） */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;700;800&family=Noto+Sans+JP:wght@400;500;700&display=swap" />
      </head>
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-40 backdrop-blur-[10px] bg-[rgba(6,8,15,.82)] border-b border-white/[.06]">
          <nav className="mx-auto max-w-[1040px] px-4 h-[60px] flex items-center justify-between gap-3">
            <Link href="/" className="flex items-baseline gap-2.5 group shrink-0">
              <Seal size={26} className="self-center shrink-0 opacity-90 transition-transform group-hover:scale-105" />
              <span className="font-display font-extrabold text-[20px] sm:text-[22px] tracking-[0.1em] sm:tracking-[0.14em] text-foreground whitespace-nowrap">{siteConfig.auctionName}</span>
              <span className="hidden sm:inline text-[10px] tracking-[0.3em] text-accent whitespace-nowrap">BANSHU MEDAKA</span>
            </Link>
            <div className="flex items-center gap-2.5 sm:gap-3.5 text-sm whitespace-nowrap min-w-0">
              <Link href="/oripa" className="text-muted hover:text-foreground font-bold">くじ</Link>
              <Link href="/auctions" className="text-muted hover:text-foreground">競市</Link>
              <Link href="/zukan" className="text-muted hover:text-foreground hidden md:inline">図鑑</Link>
              <Link href="/contests" className="text-muted hover:text-foreground hidden md:inline">品評会</Link>
              <Link href="/guide" className="text-muted hover:text-foreground hidden md:inline">説明</Link>
              {user ? (
                <>
                  {isSeller && <Link href="/sell/dashboard" className="text-muted hover:text-foreground hidden md:inline">出品</Link>}
                  {user.role === "admin" && <Link href="/admin" className="text-muted hover:text-foreground hidden md:inline">管理</Link>}
                  <Link href="/mypage" className="btn btn-ghost btn-sm">
                    マイページ{user.status === "pending" && user.role !== "admin" && (
                      <>
                        {/* スマホ幅ではバッジが入りきらないので赤い点で示す（sm以上で文字バッジ） */}
                        <span className="badge badge-hot ml-1 hidden sm:inline">承認待ち</span>
                        <span className="sm:hidden text-urgent text-[10px] ml-0.5" aria-label="承認待ち" title="承認待ち">●</span>
                      </>
                    )}
                  </Link>
                </>
              ) : (
                <Link href="/login" className="btn btn-ghost btn-sm">ログイン</Link>
              )}
            </div>
          </nav>
        </header>
        {alerts.length > 0 && (
          <div className="bg-accent text-[#140F05] text-sm">
            {alerts.map((a) => (
              <div key={a.id} className="mx-auto max-w-[1040px] px-4 py-1.5 flex items-center gap-3">
                <span className="font-black">📣</span>
                <span className="font-bold">{a.title}</span>
                {a.body && <span className="text-xs opacity-80 truncate">{a.body}</span>}
                {a.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.image_url} alt="" className="h-6 rounded ml-auto" />}
              </div>
            ))}
          </div>
        )}
        {broadcast && <Broadcast id={broadcast.id} text={broadcast.title} />}
        <main className="flex-1 mx-auto w-full max-w-[1040px] px-4 py-6 pb-12">{children}</main>
        <Kawaraban news={news} results={results} />
        <Ticker initial={tick} />
        <footer className="border-t border-white/[.06] text-xs text-muted mt-4">
          <div className="mx-auto max-w-[1040px] px-4 pt-[18px] pb-[26px] flex flex-wrap gap-x-5 gap-y-3 items-center justify-between">
            <div className="flex items-center gap-2 mr-2 opacity-90"><Seal size={20} /><span className="font-display tracking-[0.14em] text-foreground font-bold">{siteConfig.auctionName}</span><span className="text-muted">© {new Date().getFullYear()} {siteConfig.name}</span></div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <Link href="/guide" className="hover:text-foreground">使い方</Link>
              <Link href="/zukan" className="hover:text-foreground">メダカ図鑑</Link>
              <Link href="/contests" className="hover:text-foreground">品評会</Link>
              <Link href="/legal/tokushoho" className="hover:text-foreground">特定商取引法に基づく表記</Link>
              <Link href="/legal/terms" className="hover:text-foreground">利用規約</Link>
              <Link href="/legal/privacy" className="hover:text-foreground">プライバシーポリシー</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
