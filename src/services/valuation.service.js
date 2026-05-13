
const INDUSTRY_SDE_MULTIPLE = {
  automotive: 3.2,
  retail: 2.8,
  manufacturing: 3.5,
  healthcare: 4.0,
  technology: 4.5,
  hospitality: 2.5,
  services: 3.0,
  default: 3.0,
};

function normalizeIndustryKey(industry) {
  if (!industry || typeof industry !== "string") return "default";
  const key = industry.trim().toLowerCase();
  if (INDUSTRY_SDE_MULTIPLE[key] != null) return key;
  return "default";
}


export function computeListingValuation({
  industry,
  sde,
  growthRatePercent = 0,
}) {
  const key = normalizeIndustryKey(industry);
  const multiple = INDUSTRY_SDE_MULTIPLE[key] ?? INDUSTRY_SDE_MULTIPLE.default;
  const sdeNum = Number(sde) || 0;
  const growth = Number(growthRatePercent) || 0;

  const baseEstimate = Math.round(sdeNum * multiple * 100) / 100;
  const growthFactor = 1 + Math.min(Math.max(growth / 100, -0.2), 0.5) * 0.15;
  const adjusted = Math.round(baseEstimate * growthFactor * 100) / 100;
  const band = Math.max(adjusted * 0.12, adjusted * 0.05);
  const low = Math.max(0, Math.round((adjusted - band) * 100) / 100);
  const high = Math.round((adjusted + band) * 100) / 100;

  return {
    baseEstimate: adjusted,
    low,
    high,
    assumptions: {
      method: "SDE × industry multiple with growth adjustment",
      industryKey: key,
      industryMultiple: multiple,
      sde: sdeNum,
      growthRatePercent: growth,
      growthFactorApplied: Math.round(growthFactor * 1000) / 1000,
      valueBandPercentOfEstimate: Math.round((band / adjusted) * 1000) / 10,
    },
  };
}
