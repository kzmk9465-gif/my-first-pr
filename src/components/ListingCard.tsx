import Link from "next/link";
import type { Listing } from "@/lib/auctions";
import { CERTIFICATE_LABELS } from "@/lib/config";
import { formatShort, remaining, yen } from "@/lib/format";
import { favoriteAction } from "@/app/auctions/[id]/actions";

/** 競市（オークション）の出品カード。見た目は新デザイン（2026-11-28 案）のくじカードと同じ型 */
export default function ListingCard({ l, fav = false, back }: { l: Listing; fav?: boolean; back?: string }) {
  const ended = l.status === "ended" || l.status === "cancelled";
  const soon = !ended && new Date(l.ends_at).getTime() - Date.now() < 60 * 60_000; // 残り1時間未満
  return (
    <article className="card group overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50">
      <div className="relative overflow-hidden bg-black">
        <Link href={`/auctions/${l.id}`} className="block relative aspect-[4/3]">
          {l.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={l.image_url} alt={l.mystery ? "千両箱" : l.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" style={l.mystery ? { filter: "brightness(0) contrast(1.2) blur(2px)", opacity: 0.85 } : undefined} />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-muted text-xs tracking-[0.2em]" style={{ background: "radial-gradient(70% 60% at 65% 30%, rgba(201,169,97,.16), transparent 70%), linear-gradient(180deg, #152038, #0B1222 70%, #06080F)" }}>写真準備中</div>
          )}
          <span className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.05) 45%, rgba(6,8,15,.82) 100%)" }} />
          {l.certificate && (
            <span className="absolute left-2 top-2 badge badge-ok !bg-[rgba(6,8,15,.72)] backdrop-blur-sm">{CERTIFICATE_LABELS[l.certificate]} ✓</span>
          )}
          {l.status === "scheduled" && <span className="absolute right-2 top-2 badge !bg-[rgba(6,8,15,.72)] backdrop-blur-sm">開催前</span>}
          {ended && <span className="absolute right-2 top-2 badge !bg-[rgba(6,8,15,.72)] backdrop-blur-sm">{l.status === "cancelled" ? "取消" : "終了"}</span>}
          {/* 写真の上に重ねる題名（くじカードの「目玉」の型） */}
          <span className="pointer-events-none absolute left-3 right-12 bottom-2.5 font-display font-bold text-[15px] sm:text-base leading-snug line-clamp-2 drop-shadow-[0_1px_10px_rgba(0,0,0,.7)]">{l.title}</span>
        </Link>
        <form action={favoriteAction} className="absolute right-2 bottom-2">
          <input type="hidden" name="listing_id" value={l.id} />
          <input type="hidden" name="back" value={back ?? "/auctions"} />
          <button aria-label={fav ? "お気に入り解除" : "お気に入りに追加"} className={`h-8 w-8 rounded-full bg-[rgba(6,8,15,.72)] border border-white/20 text-base backdrop-blur-sm transition hover:scale-110 ${fav ? "text-urgent" : "text-muted hover:text-accent-2"}`}>
            {fav ? "♥" : "♡"}
          </button>
        </form>
      </div>
      <div className="p-3 sm:p-4 flex flex-col gap-1.5 flex-1">
        <div className="text-[11px] sm:text-xs text-muted truncate">
          出品 <Link href={`/sellers/${l.seller_slug}`} className="text-accent-2 hover:underline">{l.seller_name}</Link>
          {l.breeder && l.breeder !== l.seller_name && <span className="hidden sm:inline"> ／ 作出 {l.breeder}</span>}
        </div>
        {(Boolean(l.featured) || Boolean(l.hot) || l.min_rank > 0 || Boolean(l.passphrase_hash) || Boolean(l.mystery)) && (
          <div className="flex flex-wrap gap-1">
            {l.featured ? <span className="badge badge-star">⭐注目</span> : null}
            {l.hot ? <span className="badge badge-hot">🔥 白熱</span> : null}
            {l.min_rank > 0 ? <span className="badge badge-hot">🌑 闇市</span> : null}
            {l.passphrase_hash ? <span className="badge badge-star">🔒 限定</span> : null}
            {l.mystery ? <span className="badge badge-star">📦 千両箱</span> : null}
          </div>
        )}
        <h3 className="sr-only">
          <Link href={`/auctions/${l.id}`}>{l.title}</Link>
        </h3>
        <div className="mt-auto pt-1">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] text-muted tracking-wide">{ended ? "落札価格" : "現在価格"}</div>
              <div className="text-[22px] sm:text-[26px] price-focus leading-none whitespace-nowrap num">{yen(l.current_price)}</div>
            </div>
            <span className="text-muted text-[10px] hidden sm:inline">ID:{l.id}</span>
          </div>
          <div className="flex items-center justify-between gap-1.5 mt-2 text-[11px]">
            <span className="text-muted num">{formatShort(l.ends_at)} 終了</span>
            {ended ? (
              <span className="text-muted num whitespace-nowrap">入札 {l.bid_count}件</span>
            ) : soon ? (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold whitespace-nowrap num text-urgent border" style={{ borderColor: "rgba(228,87,61,.5)", background: "rgba(228,87,61,.12)" }}>{remaining(l.ends_at)}</span>
            ) : (
              <span className="text-muted num whitespace-nowrap">{remaining(l.ends_at)}</span>
            )}
          </div>
        </div>
        <Link href={`/auctions/${l.id}`} className={`btn w-full mt-2 !py-2.5 text-sm ${ended ? "btn-ghost" : "btn-gold"}`}>
          {ended ? "結果を見る" : "入札ページへ"}
        </Link>
      </div>
    </article>
  );
}
