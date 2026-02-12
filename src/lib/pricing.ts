/**
 * Matritwa Marketplace Pricing & Commission Helpers
 *
 * Business model
 * ─────────────
 * • Seller pays 10 % commission       → receives  price × 0.90
 * • Buyer  pays 10 % service / delivery → pays      price × 1.10
 * • Platform keeps the 20 % spread
 *
 * The same percentages apply to bargained / offer amounts.
 */

export const COMMISSION_RATE = 0.10; // 10 %

/** What the buyer pays (base price + 10 %). */
export function buyerTotal(basePrice: number): number {
  return Math.round(basePrice * (1 + COMMISSION_RATE));
}

/** Service / delivery fee the buyer pays on top. */
export function buyerFee(basePrice: number): number {
  return Math.round(basePrice * COMMISSION_RATE);
}

/** What the seller actually receives (base price − 10 %). */
export function sellerReceives(basePrice: number): number {
  return Math.round(basePrice * (1 - COMMISSION_RATE));
}

/** Platform commission deducted from the seller side. */
export function sellerFee(basePrice: number): number {
  return Math.round(basePrice * COMMISSION_RATE);
}

/** Total platform profit from both sides. */
export function platformProfit(basePrice: number): number {
  return buyerFee(basePrice) + sellerFee(basePrice);
}

/** Format a number as "Rs X,XXX". */
export function formatRs(amount: number): string {
  return `Rs ${amount.toLocaleString()}`;
}
