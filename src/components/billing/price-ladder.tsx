import { LISTING_PRICES, SLOTS_PER_PRICE, type ListingOffer } from "@/lib/pricing";
import { cn } from "@/lib/utils";

function describeTier(tier: number, offer: ListingOffer): string {
  if (tier < offer.tier) return "Sold out";
  if (tier === offer.tier) {
    return offer.slotsLeft === null
      ? "Current price"
      : `${offer.slotsLeft} of ${SLOTS_PER_PRICE} left`;
  }
  if (tier === LISTING_PRICES.length - 1) return "After that";
  return `Next ${SLOTS_PER_PRICE} listings`;
}

export function PriceLadder({ offer }: { offer: ListingOffer }) {
  return (
    <div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LISTING_PRICES.map((price, tier) => (
          <li
            key={price}
            aria-current={tier === offer.tier ? "step" : undefined}
            className={cn(
              "rounded-md px-5 py-4",
              tier === offer.tier ? "bg-accent text-on-accent" : "bg-faint text-ink-muted"
            )}
          >
            <p
              className={cn(
                "text-4xl font-medium tracking-[-0.045em]",
                tier < offer.tier && "line-through"
              )}
            >
              ${price}
            </p>
            <p className="mt-0.5 text-[13px]">{describeTier(tier, offer)}</p>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[13px] text-ink-muted">
        One payment per app, no subscription. It covers the launch and the listing. Tax may be added at checkout.
      </p>
    </div>
  );
}
