/** Listing prices in US dollars. Each price applies to 10 sold listings. */
export const LISTING_PRICES = [9, 19, 29, 39] as const;
export const SLOTS_PER_PRICE = 10;

export interface ListingOffer {
  price: number;
  /** Position of the current price in LISTING_PRICES. */
  tier: number;
  /** Listings left at this price, or null for the last price. */
  slotsLeft: number | null;
  nextPrice: number | null;
}

export function getListingOffer(sold: number): ListingOffer {
  const last = LISTING_PRICES.length - 1;
  const tier = Math.min(Math.floor(sold / SLOTS_PER_PRICE), last);
  return {
    price: LISTING_PRICES[tier],
    tier,
    slotsLeft: tier < last ? SLOTS_PER_PRICE - (sold % SLOTS_PER_PRICE) : null,
    nextPrice: tier < last ? LISTING_PRICES[tier + 1] : null,
  };
}
