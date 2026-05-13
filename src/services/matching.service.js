const W_INDUSTRY = 0.35;
const W_LOCATION = 0.25;
const W_REVENUE = 0.2;
const W_PRICE = 0.15;
const W_TYPE = 0.05;

function inRange(value, min, max) {
  if (min == null && max == null) return true;
  if (min != null && value < min) return false;
  if (max != null && value > max) return false;
  return true;
}

function rangeFit(value, min, max) {
  if (value == null || value < 0) return 0.5;
  if (min == null && max == null) return 1;
  if (min != null && max != null && max >= min) {
    if (value >= min && value <= max) return 1;
    const mid = (min + max) / 2;
    const span = (max - min) || 1;
    const dist = Math.min(Math.abs(value - min), Math.abs(value - max), Math.abs(value - mid));
    return Math.max(0, 1 - dist / (span * 2));
  }
  if (min != null && value >= min) return 1;
  if (max != null && value <= max) return 1;
  return 0.3;
}

export function scoreListingForBuyer(listing, prefs) {
  if (!prefs) return { score: 0.5, breakdown: {} };

  const industries = prefs.industries?.length ? prefs.industries.map((s) => s.toLowerCase()) : null;
  const industryMatch =
    !industries || industries.length === 0
      ? 0.7
      : industries.includes((listing.industry || "").toLowerCase())
        ? 1
        : 0.2;

  const countries = prefs.countries?.length ? prefs.countries.map((s) => s.toLowerCase()) : null;
  const country = (listing.location?.country || "").toLowerCase();
  const locationMatch =
    !countries || countries.length === 0
      ? 0.7
      : country && countries.includes(country)
        ? 1
        : 0.25;

  const rev = listing.financials?.annualRevenue;
  const revenueFit = rangeFit(rev, prefs.minRevenue, prefs.maxRevenue);

  const midPrice =
    listing.askingPriceMin != null && listing.askingPriceMax != null
      ? (listing.askingPriceMin + listing.askingPriceMax) / 2
      : listing.askingPriceMin ?? listing.askingPriceMax ?? null;
  const priceFit = rangeFit(midPrice, prefs.minAskingPrice, prefs.maxAskingPrice);

  let typeMatch = 1;
  if (prefs.listingTypes?.length) {
    typeMatch = prefs.listingTypes.includes(listing.listingType) ? 1 : 0.2;
  }

  const score =
    industryMatch * W_INDUSTRY +
    locationMatch * W_LOCATION +
    revenueFit * W_REVENUE +
    priceFit * W_PRICE +
    typeMatch * W_TYPE;

  return {
    score: Math.round(score * 1000) / 1000,
    breakdown: {
      industryMatch,
      locationMatch,
      revenueFit,
      priceFit,
      typeMatch,
    },
  };
}

export function rankListingsForBuyer(listings, prefs, { limit = 20 } = {}) {
  const scored = listings.map((l) => {
    const doc = typeof l.toObject === "function" ? l.toObject() : l;
    const { score, breakdown } = scoreListingForBuyer(doc, prefs);
    return { listing: doc, score, breakdown };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
