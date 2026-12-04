import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import Link from "next/link";
import { getCurrentUser, canBid } from "@/lib/auth";
import { CLAIM_DAYS, FREE_SHIPPING_COUNT, ORDER_EXPIRE_DAYS, RARITY_LABEL, SHIPPING_YEN, drawableOrders, myOrders, packageViews, parseOptions, unclaimedWins } from "@/lib/oripa";
import OripaCard, { type PkgLite } from "@/components/OripaCard";
import { formatDateTime } from "@/lib/format";
import { shipAllOripaAction } from "./actions";

export const metadata: Metadata = { title: "播州くじ" };
export const dynamic = "force-dynamic";

const yen = (n: number) => `${n.toLocaleString("ja-JP")} 円`;

export default async function OripaPage({ searchParams }: { searchParams: Promise<{ error?: string; paid?: string; shipped?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const canDraw = !!user && canBid(user);
  const views = packageViews(true);
  const orders = user ? drawableOrders(user.id) : [];
  const pending = user ? myOrders(user.id, 10).filter((o) => o.status === "pending") : [];
  const wins = user ? unclaimedWins(user.id) : [];

  const packages: PkgLite[] = views.map((p) => ({
    id: p.id, slug: p.slug, name: p.name, subtitle: p.subtitle, price_yen: p.price_yen, total: p.total, hue1: p.hue1, hue2: p.hue2,
    prizes: p.prizes.map((x) => ({ id: x.id, rarity: x.rarity, name: x.name, kind: x.kind, ref_price: x.ref_price, ref_note: x.ref_note, count_total: x.count_total, options: parseOptions(x.options), image_url: x.image_url })),
  }));

  return (
    <div className="space-y-6">
      <div className="sec-head pt-2">
        <h1><small>BANSHU KUJI</small>開催中のくじ</h1>
        <a href="#howto">遊び方と注意事項</a>
      </div>

      {sp.error && <p className="text-danger text-sm border border-danger/40 rounded-[12px] p-3">{sp.error}</p>}
      {sp.paid && <p className="text-ok text-sm border border-ok/40 rounded-[12px] p-3">お支払いを確認しました。下の「引ける口があります」から引いてください。</p>}
      {sp.shipped && <p className="text-ok text-sm border border-ok/40 rounded-[12px] p-3">発送依頼を受け付けました。</p>}

      {pending.length > 0 && (
        <section className="card p-4 text-sm">
          <h2 className="font-bold text-accent-2 mb-1">お支払い待ちの注文</h2>
          <ul className="divide-y divide-white/5">
            {pending.map((o) => (
              <li key={o.token} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span>{o.package_name} {o.count}口 <span className="num text-accent-2 font-bold">{yen(o.amount_yen)}</span><span className="text-xs text-muted ml-2">{formatDateTime(o.created_at)}</span></span>
                <Link href={`/oripa/order/${o.token}`} className="btn btn-ghost btn-sm">お支払い案内</Link>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted mt-1">ご注文から{ORDER_EXPIRE_DAYS}日以内にお支払いがない場合、注文は自動的に無効になります。</p>
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[22px]">
        {packages.map((p, i) => (
          <OripaCard key={p.id} pkg={p} remaining={views[i].remaining} sellable={views[i].sellable} loggedIn={!!user} canDraw={canDraw}
            orders={orders.filter((o) => o.package_id === p.id).map((o) => ({ token: o.token, left: o.count - o.drawn }))} />
        ))}
        {packages.length === 0 && <div className="ghost">ただいま販売中のくじはありません。<br />次のくじをお待ちください。</div>}
      </section>

      {wins.length > 0 && (
        <section className="card p-4" style={{ borderColor: "rgba(201,169,97,.45)" }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-accent-2">発送依頼がまだの当選品（{wins.length}点）</h2>
            <form action={shipAllOripaAction} id="ship-all">
              <input type="hidden" name="ids" value={wins.map((w) => w.id).join(",")} />
              <button className="btn btn-sm">🚚 まとめて発送依頼する</button>
            </form>
          </div>
          <ul className="divide-y divide-white/5 text-sm mt-2">
            {wins.map((w) => (
              <li key={w.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span className="flex flex-wrap items-center gap-1.5"><span><span className={`chip ${w.rarity}`}>{RARITY_LABEL[w.rarity]}</span>{w.prize_name}</span>
                  {parseOptions(w.options).length > 0 && (
                    <select name={`choice_${w.id}`} form="ship-all" required defaultValue="" className="input !py-1 text-xs max-w-[16rem]" aria-label="選べる賞の選択">
                      <option value="" disabled>🎁 どれにするか選ぶ</option>
                      {parseOptions(w.options).map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  )}
                </span>
                <span className="text-xs text-muted whitespace-nowrap"><a className="underline text-accent-2 mr-2" href={`/gacha/index.html?draw=${w.id}`} target="_blank" rel="noreferrer">演出を見る</a>{formatDateTime(w.created_at)}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted mt-1">当選から{CLAIM_DAYS}日以内に発送依頼をしてください。期限を過ぎた当選品は権利放棄とみなされます（利用規約）。「選べる賞」は、どれにするかを選んでから発送依頼してください（選んだ後の変更はできません）。</p>
        </section>
      )}

      <section className="card p-5" id="howto">
        <h2 className="font-display text-lg font-bold tracking-[0.08em] mb-2">遊び方と注意事項</h2>
        <ol className="text-sm text-muted list-decimal pl-5 space-y-1">
          <li>くじを選んで口数を決め、「このくじを引く」。お支払い（銀行振込、またはお試し環境ではテスト決済）を済ませます。</li>
          <li>入金の確認後、「引ける口があります」から引けます。開封の演出（炎・龍・祝福から選べます）のあと当選品が出ます。演出はとばすこともできます。</li>
          <li>当選品は<strong className="text-foreground">発送依頼</strong>をすると、お店から発送します（生体は天候と状態を見て原則7日以内）。</li>
        </ol>
        <ul className="text-xs text-muted mt-3 space-y-0.5 list-disc pl-5">
          <li>各くじは総口数と各賞の本数が先に決まっていて、引かれた分だけ減ります。残り口数は常に表示します（賞ごとの残本数は表示しません）。</li>
          <li>全口が賞品付きです。当選品のポイント化・買い取り・他の商品との交換はできません。</li>
          <li>一部の賞は「選べる賞」です（例: メダカかエサか用品）。当選した方が発送依頼のときに選択肢の中から1つ選びます。</li>
          <li>18歳未満の方はご購入いただけません。購入後の返金はできません。</li>
          <li>送料は1回の注文につき{yen(SHIPPING_YEN)}（{FREE_SHIPPING_COUNT}口以上で無料）。口の代金と合わせて1回でお支払いいただきます。</li>
          <li>参考価格は、当店のオークション（競市）での落札実績か、それが無い品種は他店の落札価格の目安です（根拠・件数・時期は各賞に記載）。当店の販売価格ではなく、価値を保証するものではありません。</li>
          <li>お問い合わせ・入金のご連絡は{siteConfig.line.addFriendUrl ? <a className="text-line underline" href={siteConfig.line.addFriendUrl} target="_blank" rel="noreferrer">{siteConfig.name}の公式LINE</a> : siteConfig.name + "の公式LINE"}へ。</li>
        </ul>
      </section>

      {/* 競市への導線 */}
      <section className="ichi -mx-4 sm:mx-0 sm:rounded-[18px] sm:border sm:border-white/[.08]">
        <div className="inner">
          <div>
            <div className="eyebrow">BANSHU ICHI</div>
            <h2>競市（オークション）</h2>
            <p>1匹ずつの出品を、会員だけで競り落とす。自動入札と終了間際の自動延長つき。</p>
          </div>
          <Link className="btn btn-ghost" href="/auctions">出品中の個体を見る</Link>
        </div>
      </section>
    </div>
  );
}
