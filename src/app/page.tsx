import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/config";
import { FREE_SHIPPING_COUNT, SHIPPING_YEN, packageViews } from "@/lib/oripa";

export const metadata: Metadata = { title: "播州めだかのくじと競市" };
export const dynamic = "force-dynamic";

const yen = (n: number) => n.toLocaleString("ja-JP");

/**
 * トップ（新デザイン 2026-11-28 案・12/4 社長GO）。
 * ヒーロー → 信頼の帯 → 開催中のくじ（紹介・購入は /oripa） → 競市の帯。
 * 写真は実物が入るまで CSS の面で仮置き（生成画像・ダミー写真は使わない）。
 */
export default function HomePage() {
  const views = packageViews(true);
  return (
    <div className="-mt-6 sm:mt-0 space-y-0">
      {/* ヒーロー：スマホは画面幅いっぱい（-mx-4 で余白を打ち消す。100vw は横スクロールの元なので使わない）、PCは枠内の角丸ボックス */}
      <section className="hero -mx-4 sm:mx-0 sm:rounded-t-[18px] sm:border sm:border-b-0 sm:border-white/[.08]">
        <div className="photo">
          <div className="placeholder" aria-hidden />
          <div className="shade" aria-hidden />
          <div className="copy">
            <div className="eyebrow">{siteConfig.name} 公式</div>
            <h1>極上の一匹と、<br />出会う。</h1>
            <p>店主が育てた{siteConfig.name}を、くじとオークションで。全口が賞品付き、当たった魚はそのままお届けします。</p>
            <div className="cta">
              <Link className="btn btn-gold" href="/oripa">くじを見る</Link>
              <Link className="btn btn-ghost" href="/auctions">オークションを見る</Link>
            </div>
          </div>
        </div>
      </section>
      <div className="trust -mx-4 sm:mx-0 sm:border-x sm:border-x-white/[.08] sm:rounded-b-[18px]">
        <div className="inner">
          <div><b>全口 賞品付き</b>はずれ無し</div>
          <div><b>会員制・18歳以上</b>承認後に購入</div>
          <div><b>生体は状態を見て発送</b>原則7日以内</div>
        </div>
      </div>

      {/* 開催中のくじ（紹介） */}
      <section className="pt-[34px] pb-[10px]" id="kuji">
        <div className="sec-head">
          <h2><small>BANSHU KUJI</small>開催中のくじ</h2>
          <Link href="/oripa#howto">遊び方と注意事項</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[22px]">
          {views.map((p) => {
            const top = p.prizes.find((z) => z.rarity === "S") ?? p.prizes[0];
            const soldOut = p.remaining <= 0;
            return (
              <article key={p.id} className="kuji">
                <Link href={`/oripa#kuji-${p.slug}`} className="photo block" aria-label={`${p.name} の詳細へ`}>
                  <div className="placeholder">写真準備中</div>
                  <div className="shade" aria-hidden />
                  <div className="left num">残り <b>{p.remaining}</b> / {p.total}口</div>
                  {top && <div className="tag"><span className="rank"><i />{top.rarity}賞 目玉</span><span className="name">{top.name}</span></div>}
                  {soldOut && <div className="soldout">完売</div>}
                </Link>
                <div className="body">
                  <div>
                    <h3>{p.name}</h3>
                    {p.subtitle && <p className="sub">{p.subtitle}</p>}
                  </div>
                  <div className="price">
                    <div className="yen num"><small>1口</small>{yen(p.price_yen)}<span>円</span></div>
                    <div className="cond text-right">税込<br />送料 {yen(SHIPPING_YEN)}円／1回（{FREE_SHIPPING_COUNT}口以上で無料）</div>
                  </div>
                  <div className="meter"><i style={{ width: `${p.total > 0 ? Math.max(2, Math.round((p.remaining / p.total) * 100)) : 0}%` }} /></div>
                  <Link className="btn btn-gold" href={`/oripa#kuji-${p.slug}`}>{soldOut ? "このくじを見る" : "このくじを引く"}</Link>
                </div>
              </article>
            );
          })}
          {views.length === 0 && <div className="ghost">ただいま準備中のくじはありません。<br />次のくじをお待ちください。</div>}
        </div>
      </section>

      {/* 競市の帯 */}
      <section className="ichi mt-[30px] -mx-4 sm:mx-0 sm:rounded-[18px] sm:border sm:border-white/[.08]" id="ichi">
        <div className="inner">
          <div>
            <div className="eyebrow">BANSHU ICHI</div>
            <h2>競市（オークション）</h2>
            <p>1匹ずつの出品を、会員だけで競り落とす。自動入札と終了間際の自動延長つき。落札した個体には販売証明を発行します。</p>
          </div>
          <Link className="btn btn-ghost" href="/auctions">出品中の個体を見る</Link>
        </div>
      </section>
    </div>
  );
}
