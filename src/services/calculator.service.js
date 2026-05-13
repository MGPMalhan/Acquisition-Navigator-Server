const INDUSTRY_WCTR = {
  retail: 4.2,
  manufacturing: 3.5,
  services: 6,
  technology: 7.5,
  healthcare: 3.8,
  food: 4,
  construction: 3.2,
  other: 4,
};

export function computeExitValue({
  totalRevenue,
  industryRiskMultiple,
  growthRatePercent,
  customerStabilityMultiple,
  ownerDependenceMultiple,
  ageMultiple,
}) {
  const revenue = Number(totalRevenue) || 0;
  const risk = Number(industryRiskMultiple) || 1;
  const growth = Number(growthRatePercent) || 0;
  const cust = Number(customerStabilityMultiple) || 1;
  const owner = Number(ownerDependenceMultiple) || 1;
  const age = Number(ageMultiple) || 1;

  const combined = risk * cust * owner * age;
  const g = Math.min(Math.max(growth, 0), 100);
  const growthAdj = 1 + g / 200;
  const raw = revenue * combined * growthAdj;
  const eaev = Math.round(raw / 1000) * 1000;

  return {
    estimatedAdjustedExitValuation: eaev,
    inputs: {
      totalRevenue: revenue,
      industryRiskMultiple: risk,
      growthRatePercent: growth,
      customerStabilityMultiple: cust,
      ownerDependenceMultiple: owner,
      ageMultiple: age,
    },
  };
}

export function computeNetWorkingCapital({
  industry,
  cash,
  accountsReceivable,
  stockInventory,
  shortTermInvestment,
  accountsPayable,
  unearnedRevenue,
  taxPayable,
  accruedExpenses,
  tradeDebt,
  grossSales,
  salesReturns,
  expectedGrowthRatePercent,
}) {
  const currentAssets =
    (Number(cash) || 0) +
    (Number(accountsReceivable) || 0) +
    (Number(stockInventory) || 0) +
    (Number(shortTermInvestment) || 0);
  const currentLiabilities =
    (Number(accountsPayable) || 0) +
    (Number(unearnedRevenue) || 0) +
    (Number(taxPayable) || 0) +
    (Number(accruedExpenses) || 0) +
    (Number(tradeDebt) || 0);
  const netWorkingCapital = Math.round((currentAssets - currentLiabilities) * 100) / 100;

  const baseNetSales = Math.max(
    0,
    (Number(grossSales) || 0) - (Number(salesReturns) || 0)
  );
  const growthPct = Math.min(Math.max(Number(expectedGrowthRatePercent) || 0, -50), 100);
  const adjustedNetSales =
    Math.round(baseNetSales * (1 + growthPct / 100) * 100) / 100;

  const key = typeof industry === "string" ? industry.toLowerCase().trim() : "";
  const industryBenchmarkWctr =
    key && INDUSTRY_WCTR[key] != null ? INDUSTRY_WCTR[key] : null;
  const industrySuggestedNwc =
    industryBenchmarkWctr != null && industryBenchmarkWctr > 0
      ? Math.round((adjustedNetSales / industryBenchmarkWctr) * 100) / 100
      : null;

  const wctrDen = netWorkingCapital;
  const workingCapitalTurnoverRatio =
    wctrDen !== 0
      ? Math.round((adjustedNetSales / wctrDen) * 100) / 100
      : null;

  return {
    recommendedNetWorkingCapital: netWorkingCapital,
    netWorkingCapital,
    netSales: adjustedNetSales,
    baseNetSales: Math.round(baseNetSales * 100) / 100,
    expectedGrowthRatePercent: growthPct,
    workingCapitalTurnoverRatio,
    currentAssets,
    currentLiabilities,
    industry: key || null,
    industryBenchmarkWctr,
    industrySuggestedNwc,
  };
}

/** Monthly payment for amortising loan (principal, annual % rate, term in years). */
function monthlyPayment(principal, annualRate, years) {
  const n = Math.max(1, Math.floor(Number(years) || 1) * 12);
  const r = (Number(annualRate) || 0) / 100 / 12;
  const p = Math.max(0, Number(principal) || 0);
  if (p === 0) return 0;
  if (r === 0) return p / n;
  const pow = (1 + r) ** n;
  return (p * r * pow) / (pow - 1);
}

function annualLoanPaymentAmount(principal, annualRate, years) {
  const m = monthlyPayment(principal, annualRate, years);
  return Math.round(m * 12 * 100) / 100;
}

function riskFromCoverageRatio(coverageRatio) {
  if (!Number.isFinite(coverageRatio) || coverageRatio <= 0) return "High";
  if (coverageRatio >= 2) return "Low";
  if (coverageRatio >= 1.3) return "Medium";
  return "High";
}

export function computeDealAffordability({
  cashAvailable,
  leveragePercent,
  interestRatePercent,
  loanTermYears,
  sdeMultiple,
  businessSde,
}) {
  const cash = Number(cashAvailable) || 0;
  const leverage = Math.min(Math.max(Number(leveragePercent) || 0, 0), 100) / 100;
  const rate = Number(interestRatePercent) || 0;
  const years = Number(loanTermYears) || 1;
  const multiple = Number(sdeMultiple) || 1;
  const sde = Number(businessSde) || 0;

  const estimatedBusinessPrice = Math.round(sde * multiple * 100) / 100;
  const loanAmountNeeded = Math.max(
    0,
    Math.round(estimatedBusinessPrice * leverage * 100) / 100
  );
  const cashNeeded = Math.round((estimatedBusinessPrice - loanAmountNeeded) * 100) / 100;

  const monthly = monthlyPayment(loanAmountNeeded, rate, years);
  const annualPayment = annualLoanPaymentAmount(loanAmountNeeded, rate, years);
  const incomeAfterLoan = Math.round((sde - annualPayment) * 100) / 100;

  const coverageRatio =
    annualPayment > 0 ? Math.round((sde / annualPayment) * 1000) / 1000 : null;
  const riskLevel =
    annualPayment <= 0 ? "Low" : riskFromCoverageRatio(coverageRatio);

  return {
    estimatedBusinessPrice,
    loanAmountNeeded,
    cashNeeded,
    monthlyLoanPayment: Math.round(monthly * 100) / 100,
    annualLoanPayment: annualPayment,
    incomeAfterLoan,
    cashAvailable: cash,
    coverageRatio,
    riskLevel,
  };
}

/**
 * Max acquisition price: limited by cash for equity (down payment) and by
 * SDE/debt coverage assuming target SDE ≈ price / sdeMultiple.
 */
export function computeBuyingPower({
  cashAvailable,
  leveragePercent,
  interestRatePercent,
  loanTermYears,
  sdeMultiple,
  minCoverageRatio,
}) {
  const cash = Math.max(0, Number(cashAvailable) || 0);
  const L = Math.min(Math.max(Number(leveragePercent) || 0, 0), 100) / 100;
  const rate = Number(interestRatePercent) || 0;
  const years = Math.max(0.25, Number(loanTermYears) || 1);
  const multiple = Math.max(0.1, Number(sdeMultiple) || 3);
  const minCov = Math.max(1, Number(minCoverageRatio) || 1.3);

  if (L >= 1) {
    return {
      success: false,
      message: "Leverage must be less than 100%.",
    };
  }

  const maxPriceByCash = cash > 0 ? cash / (1 - L) : 0;

  const coverageAtPrice = (price) => {
    if (price <= 0) return Number.POSITIVE_INFINITY;
    const loan = price * L;
    const annual = annualLoanPaymentAmount(loan, rate, years);
    if (annual < 1e-8) return Number.POSITIVE_INFINITY;
    const impliedSde = price / multiple;
    return impliedSde / annual;
  };

  let maxPriceByCoverage = maxPriceByCash;
  if (maxPriceByCash > 0 && coverageAtPrice(maxPriceByCash) < minCov) {
    let lo = 0;
    let hi = maxPriceByCash;
    for (let i = 0; i < 64; i++) {
      const mid = (lo + hi) / 2;
      if (coverageAtPrice(mid) >= minCov) lo = mid;
      else hi = mid;
    }
    maxPriceByCoverage = lo;
  }

  const maxAffordablePrice =
    Math.round(Math.min(maxPriceByCash, maxPriceByCoverage) * 100) / 100;
  const limitingFactor =
    maxPriceByCoverage < maxPriceByCash - 1e-6 ? "coverage" : "cash";

  const loanAtMax = Math.round(maxAffordablePrice * L * 100) / 100;
  const downPayment = Math.round((maxAffordablePrice - loanAtMax) * 100) / 100;
  const monthly = monthlyPayment(loanAtMax, rate, years);
  const annualPay = annualLoanPaymentAmount(loanAtMax, rate, years);
  const impliedSdeAtMax =
    Math.round((maxAffordablePrice / multiple) * 100) / 100;
  const coverageAtMax =
    annualPay > 0
      ? Math.round((impliedSdeAtMax / annualPay) * 1000) / 1000
      : null;

  return {
    success: true,
    maxAffordablePrice,
    limitingFactor,
    maxPriceByCash: Math.round(maxPriceByCash * 100) / 100,
    maxPriceByCoverage: Math.round(maxPriceByCoverage * 100) / 100,
    loanAmount: loanAtMax,
    downPayment,
    monthlyLoanPayment: Math.round(monthly * 100) / 100,
    annualLoanPayment: annualPay,
    impliedSde: impliedSdeAtMax,
    coverageRatio: coverageAtMax,
    inputs: {
      cashAvailable: cash,
      leveragePercent: L * 100,
      interestRatePercent: rate,
      loanTermYears: years,
      sdeMultiple: multiple,
      minCoverageRatio: minCov,
    },
  };
}
