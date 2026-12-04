"use client";

import { useEffect, useRef, useState } from "react";
import type { DrawResult, Rarity } from "@/lib/oripa";

const RANK: Record<Rarity, number> = { S: 4, A: 3, B: 2, C: 1 };
const LABEL: Record<Rarity, string> = { S: "S賞", A: "A賞", B: "B賞", C: "C賞" };
/* 新デザインの配色（金を基調）: S=明るい金 A=金 B=銀 C=灰 */
const HUES: Record<Rarity, [string, string]> = {
  S: ["#E6CF8C", "#A9883F"],
  A: ["#C9A961", "#7A6230"],
  B: ["#D7DCE6", "#6B7484"],
  C: ["#8E97A8", "#3B4252"],
};
const yen = (n: number) => `${n.toLocaleString("ja-JP")} 円`;

/** cinema = 極彩降臨の演出(同じサイトの /gacha/ を枠内で再生) → reveal = 当選カード */
type Step = "cinema" | "reveal";

type Props = {
  pkgName: string;
  drawCount: number;
  /** 抽選のたびに増える識別子。変わると演出を頭から再生する。 */
  drawId: number;
  results: DrawResult[] | null;
  /** この注文で引ける残りの口数 */
  left: number;
  busy?: boolean;
  error?: string | null;
  onClose: () => void;
  onShip: () => void;
  onAgain: () => void;
};

/**
 * 開封演出。抽選が確定したら「極彩降臨」(public/gacha)を枠内で再生し、演出の「景品を確認する」(またはとばす)で当選カードへ。
 * 演出ページは当選記録IDだけを受け取り、等級・景品はサーバーの記録から読む(URLを書き換えても景品は変わらない)。
 * 当選品は必ず発送する（ポイント還元・買い戻しのボタンは置かない）。
 */
export default function GachaModal({ pkgName, drawCount, drawId, results, left, busy, error, onClose, onShip, onAgain }: Props) {
  const [step, setStep] = useState<Step>("cinema");
  const [ended, setEnded] = useState(false); // 演出が結果画面に着いたら「とばす」を消す
  const frame = useRef<HTMLIFrameElement | null>(null);

  // 演出ページからの合図(同じサイトからだけ受け取る): done=景品を確認する／とじる
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const d = e.data as { type?: string; action?: string } | null;
      if (!d || d.type !== "banshu-gacha") return;
      if (d.action === "result") setEnded(true);
      if (d.action === "done") setStep("reveal");
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // 新しい抽選が来たら演出を頭から
  useEffect(() => { setStep("cinema"); setEnded(false); }, [drawId]);

  if (results === null) return null;
  const best = results.reduce<Rarity>((a, r) => (RANK[r.rarity] > RANK[a] ? r.rarity : a), "C");
  // 演出ページは「確定した当選記録のID」だけを受け取り、記録をサーバーから読んで再生する(等級や景品はURLで渡さない)
  const bestResult = results.reduce((a, r) => (RANK[r.rarity] > RANK[a.rarity] ? r : a), results[0]);
  const [c1] = HUES[best];
  const unshipped = results.filter((r) => r.status === "won" && r.options.length === 0).length;
  const choosable = results.filter((r) => r.status === "won" && r.options.length > 0).length;
  const requested = results.filter((r) => r.status !== "won").length; // この画面で発送依頼した点数
  const cinemaSrc = `/gacha/index.html?draw=${bestResult.id}&app=1`;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      style={{ paddingTop: "max(1rem, env(safe-area-inset-top,0px))", paddingBottom: "max(1rem, env(safe-area-inset-bottom,0px))" }}
      role="dialog" aria-modal="true" aria-label="くじ抽選">
      {/* 水底の背景 */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 30%, #121B30, #06080F 70%)" }} />
      <button aria-label="閉じる" onClick={onClose}
        className="absolute z-10 h-9 w-9 rounded-full border border-white/15 text-muted hover:text-foreground bg-black/40"
        style={{ top: "max(.75rem, env(safe-area-inset-top,0px))", right: "max(.75rem, env(safe-area-inset-right,0px))" }}>✕</button>

      {/* 中央演出 */}
      <div className="relative w-full max-w-lg text-center">
        {step === "cinema" ? (
          <div className="fixed inset-0 z-[5]">
            <iframe key={bestResult.id} ref={frame} src={cinemaSrc} title="極彩降臨 開封演出" allow="autoplay"
              className="absolute inset-0 w-full h-full border-0" style={{ background: "#070914" }} />
            {!ended && <button type="button" onClick={() => setStep("reveal")}
              className="absolute left-1/2 -translate-x-1/2 text-xs text-white/80 underline bg-black/50 rounded-full px-3 py-1"
              style={{ bottom: "max(.6rem, env(safe-area-inset-bottom,0px))" }}>{pkgName} ・ {drawCount}口 ｜ 演出をとばして結果へ ≫</button>}
          </div>
        ) : (
          <div className="anim-in">
            <p className="eyebrow">RESULT</p>
            <h2 className="font-display text-2xl font-bold tracking-[0.08em] mb-3" style={{ color: c1 }}>当選結果</h2>
            <div className={`grid gap-2.5 ${results.length > 1 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1 max-w-xs mx-auto"} max-h-[46vh] overflow-y-auto px-0.5 py-1`}>
              {results.map((r, i) => <ResultCard key={r.id} r={r} delay={i * 0.06} single={results.length === 1} />)}
            </div>

            {error && <p className="text-danger text-sm mt-2">{error}</p>}

            <div className="mt-4 grid gap-2.5">
              {unshipped > 0 ? (
                <button onClick={onShip} disabled={busy} className="btn btn-gold w-full">🚚 当選品を発送依頼する（{unshipped}点{choosable > 0 ? "・選べる賞を除く" : ""}）</button>
              ) : requested > 0 ? (
                <p className="text-sm text-accent-2 border rounded-[12px] p-2.5" style={{ borderColor: "rgba(201,169,97,.45)", background: "rgba(201,169,97,.08)" }}>🚚 発送依頼を受け付けました（{requested}点）。発送までお待ちください。</p>
              ) : null}
              {choosable > 0 && (
                <p className="text-sm text-accent-2 border rounded-[12px] p-2.5 text-left" style={{ borderColor: "rgba(201,169,97,.45)", background: "rgba(201,169,97,.08)" }}>🎁 選べる賞が{choosable}点あります。とじた後、ページ下の「発送依頼がまだの当選品」でどれにするか（メダカかエサかなど）を選んでから発送依頼してください。</p>
              )}
              {left > 0 && <button onClick={onAgain} disabled={busy} className="btn btn-ghost w-full">続けて引く（この注文の残り {left} 口）</button>}
              <button type="button" onClick={() => { setEnded(false); setStep("cinema"); }} className="btn btn-ghost btn-sm w-full">🎬 もう一度演出を見る（{LABEL[bestResult.rarity]}）</button>
              <button onClick={onClose} className="text-xs text-muted underline mt-0.5">とじる</button>
            </div>
            <p className="mt-3 text-[11px] text-muted">当選品は後からマイページ／播州くじのページでも発送依頼できます（当選から30日以内）。</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultCard({ r, delay, single }: { r: DrawResult; delay: number; single: boolean }) {
  const [c1, c2] = HUES[r.rarity];
  const shipped = r.status !== "won";
  return (
    <div className={`anim-reveal rounded-[14px] border overflow-hidden text-left rank-${r.rarity}`}
      style={{ animationDelay: `${delay}s`, borderColor: r.rarity === "S" || r.rarity === "A" ? c1 : "rgba(255,255,255,.12)", background: "#111A2B" }}>
      <div className={`relative ${single ? "aspect-[4/3]" : "aspect-square"} flex items-center justify-center overflow-hidden`}
        style={{ background: r.imageUrl ? `url(${r.imageUrl}) center/cover` : `radial-gradient(circle at 40% 30%, ${c2}, ${c1} 70%, #06080F)` }}>
        <span className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(110deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%)", animation: "oripa-sheen 2.4s ease-in-out infinite", animationDelay: `${delay}s` }} />
        {!r.imageUrl && <span className="relative font-display font-bold text-white/90" style={{ fontSize: single ? "2rem" : "1.2rem", letterSpacing: ".1em", textShadow: "0 2px 12px rgba(0,0,0,.5)" }}>{LABEL[r.rarity]}</span>}
        <span className="absolute top-1.5 left-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full num"
          style={{ color: "#140F05", background: c1 }}>{LABEL[r.rarity]}</span>
      </div>
      <div className="p-2.5">
        <div className={`font-bold leading-snug ${single ? "text-sm" : "text-[11px]"} line-clamp-2`}>{r.name}</div>
        <div className="text-[10px] text-muted mt-0.5">参考価格 <span className="num">{yen(r.refPrice)}</span></div>
        {r.options.length > 0 && !shipped && <div className="text-[10px] mt-0.5 text-accent-2">🎁 選べる賞: {r.options.join("／")}</div>}
        {shipped && <div className="text-[10px] mt-0.5 text-accent-2">🚚 発送依頼済み</div>}
      </div>
    </div>
  );
}
