const aed = new Intl.NumberFormat("en-AE", {
  style: "currency",
  currency: "AED",
  minimumFractionDigits: 2,
});

export function fmtAED(amount: number): string {
  return aed.format(amount);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
