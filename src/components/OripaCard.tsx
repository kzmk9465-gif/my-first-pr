"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import GachaModal from "./GachaModal";
import { buyOripaAction, drawOripaAction, shipOripaAction } from "@/app/oripa/actions";
import type { DrawResult, Rarity } from "@/lib/oripa";
import { FREE_SHIPPING_COUNT, SHIPPING_YEN, shippingFor } from "@/lib/oripa-shipping";

export type PrizeLite = { id: number; rarity: Rarity; name: string; kind: string; ref_price: number; ref_note?: string; count_total: number; options: string[]; image_url?: string | null };
export type PkgLite = {
  id: number; slug: string; name: string; subtitle: string; price_yen: number; total: number;
  hue1: string; hue2: string; prizes: PrizeLite[];
};
export type OrderLite = { token: string; left: number };

const yen = (n: number) => `${n.toLocaleString("ja-JP")} 円`;
const num = (n: number) => n.toLocaleString("ja-JP");
const LABEL: Record<Rarity, string> = { S: "S賞", A: "A賞", B: "B賞", C: "C賞" };

/**
 * 播州くじのカード（新デザイン 2026-11-28 案）。
 * 写真枠：目玉（S賞）の実物写真が入るまで「写真準備中」の面。賞ごとの写真も実物が登録されるまで点線の枠。
 * 仕様は変えない：各賞の本数は箱全体の数だけ（賞ごとの残本数は出さない・11/28 社長決定）、「選べる賞」は発送依頼のときに1つ選ぶ。
 */
export default function OripaCard({ pkg, remaining: remaining0, sellable, loggedIn, canDraw, orders: orders0 }: {
  pkg: PkgLite; remaining: number; sellable: boolean; loggedIn: boolean; canDraw: boolean; orders: OrderLite[];
}) {
  const [remaining, setRemaining] = useState(remaining0);
  const [orders, setOrders] = useState(orders0);
  const prizes = pkg.prizes; // 各賞の本数（箱全体）。賞ごとの残本数は画面に出さない（11/28 社長決定）
  const [results, setResults] = useState<DrawResult[] | null>(null);
  const [drawId, setDrawId] = useState(0);
  const [count, setCount] = useState(1);
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const soldPct = pkg.total > 0 ? Math.round(((pkg.total - remaining) / pkg.total) * 100) : 100;
  const soldOut = remaining <= 0;
  const top = prizes.find((p) => p.rarity === "S") ?? prizes[0];

  const runDraw = (token: string, n: number) => {
    setError(null);
    start(async () => {
      const r = await drawOripaAction(token, n);
      if (!r.ok) { setError(r.error); return; }
      setResults(r.results); setRemaining(r.remaining); setCount(n); setActive(token); setDrawId((d) => d + 1);
      setOrders((prev) => prev.map((o) => (o.token === token ? { ...o, left: r.left } : o)).filter((o) => o.left > 0));
    });
  };

  const onAgain = () => {
    if (!active) return;
    const o = orders.find((x) => x.token === active);
    if (!o) return;
    runDraw(active, Math.min(count, o.left));
  };

  const onShip = () => {
    if (!results) return;
    setError(null);
    // 選べる賞は選択肢を決めてから（ページ下の一覧で）依頼する。ここでは通常の賞だけ依頼する
    const ids = results.filter((x) => x.status === "won" && x.options.length === 0).map((x) => x.id);
    if (ids.length === 0) return;
    start(async () => {
      const r = await shipOripaAction(ids);
      if (!r.ok) { setError(r.error); return; }
      setResults((prev) => prev && prev.map((x) => (ids.includes(x.id) ? { ...x, status: "ship_requested" } : x)));
    });
  };

  const activeLeft = active ? orders.find((o) => o.token === active)?.left ?? 0 : 0;

  return (
    <article className="kuji" id={`kuji-${pkg.slug}`}>
      {/* 写真枠（目玉の実物写真が入るまでの仮の面） */}
      <div className="photo">
        {top?.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={top.image_url} alt={`${LABEL[top.rarity]} ${top.name}`} loading="lazy" />
        ) : (
          <div className="placeholder">写真準備中</div>
        )}
        <div className="shade" aria-hidden />
        <div className="left num">残り <b>{remaining}</b> / {pkg.total}口</div>
        {top && <div className="tag"><span className="rank"><i />{LABEL[top.rarity]} 目玉</span><span className="name">{top.name}</span></div>}
        {soldOut && <div className="soldout">完売</div>}
      </div>

      <div className="body">
        <div>
          <h3>{pkg.name}</h3>
          {pkg.subtitle && <p className="sub">{pkg.subtitle}</p>}
        </div>

        {/* 価格と残り */}
        <div className="price">
          <div className="yen num"><small>1口</small>{num(pkg.price_yen)}<span>円</span></div>
          <div className="cond text-right">税込<br />送料 {num(SHIPPING_YEN)}円／1回（{FREE_SHIPPING_COUNT}口以上で無料）</div>
        </div>
        <div className="meter"><i style={{ width: `${Math.min(100, Math.max(2, 100 - soldPct))}%` }} /></div>
        <p className="cond"><b>18歳以上の会員限定</b> ・ 購入後の返金・ポイント化・買い取りはできません ・ 本数は箱全体の数です</p>

        {/* 引ける口（入金済み） */}
        {orders.length > 0 && (
          <div className="note-gold space-y-1.5">
            <div className="text-xs font-bold text-accent-2">引ける口があります</div>
            {orders.map((o) => (
              <div key={o.token} className="flex items-center justify-between gap-2 text-xs">
                <span className="num">残り {o.left} 口</span>
                <span className="flex gap-1.5">
                  <button onClick={() => runDraw(o.token, 1)} disabled={busy} className="btn btn-sm">1口引く</button>
                  {o.left > 1 && <button onClick={() => runDraw(o.token, Math.min(10, o.left))} disabled={busy} className="btn btn-sm">まとめて{Math.min(10, o.left)}口</button>}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 購入 */}
        {!loggedIn ? (
          <Link href="/login?next=/oripa" className="btn btn-gold">ログインしてこのくじを引く</Link>
        ) : !canDraw ? (
          <p className="cond border border-white/10 rounded-[10px] p-3 text-center">会員承認後にくじを購入できます。</p>
        ) : !sellable || soldOut ? (
          <p className="cond border border-white/10 rounded-[10px] p-3 text-center">{soldOut ? "完売しました。" : "準備中です。"}</p>
        ) : (
          <form action={buyOripaAction} className="grid gap-2">
            <input type="hidden" name="slug" value={pkg.slug} />
            <select name="count" defaultValue={1} className="input" aria-label="口数">
              {Array.from({ length: Math.min(10, remaining) }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}口（{yen(pkg.price_yen * n + shippingFor(n))}{shippingFor(n) ? " 送料込" : " 送料無料"}）</option>
              ))}
            </select>
            <button className="btn btn-gold">このくじを引く</button>
          </form>
        )}
        {error && results === null && <p className="text-danger text-xs">{error}</p>}

        {/* 箱の中身（各賞の本数＝箱全体の数。残本数は出さない） */}
        <ul className="prizes">
          {prizes.map((p) => (
            <li key={p.id} className="prize">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt="" loading="lazy" />
              ) : (
                <div className="ph">写真<br />準備中</div>
              )}
              <div className="t">
                <span className={`chip ${p.rarity}`}>{LABEL[p.rarity]}</span>{p.name}
                {p.options.length > 0 && <small className="opt">🎁 {p.options.join(" ／ ")} から1つ</small>}
                <small>参考 {yen(p.ref_price)}{p.ref_note ? `（${p.ref_note}）` : ""}</small>
              </div>
              <div className="n num"><b>{p.count_total}</b>本</div>
            </li>
          ))}
        </ul>
        <p className="foot">合計{pkg.total}本＝総口数。全口が賞品付き。賞ごとの残本数は表示しません。</p>
        <details>
          <summary>参考価格の根拠・発送について</summary>
          <p>参考価格は当店のオークション（競市）での落札実績か、それが無い品種は他店の落札価格の目安です。当店の販売価格ではなく、価値を保証するものではありません。</p>
          <p>当選品は発送依頼をすると、お店から発送します。生体は天候と個体の状態を見て原則7日以内。気温が低い時期は保温材を同梱するか、適温の時期まで預かることがあります。</p>
          <p>「選べる賞」は、当選した方が発送依頼のときに選択肢の中から1つ選びます（選んだ後の変更はできません）。</p>
        </details>
      </div>

      <GachaModal
        pkgName={pkg.name} drawCount={count} drawId={drawId}
        results={results} left={activeLeft} busy={busy} error={error}
        onClose={() => setResults(null)} onShip={onShip} onAgain={onAgain}
      />
    </article>
  );
}
