const reviewed = new Set([
  "FIN-TRADE-CREDIT","FIN-BANK-LOAN","FIN-BANK-SETTLE",
  "FIN-LIQUIDITY-DUE",
  "FIN-DISCOUNT",
  "FIN-DURATION",
  "FIN-BALANCE-WC",
  "FIN-LEVERAGE",
  "FIN-INFLATION",
  "FIN-BOND-RATE",
  "FIN-OWNERSHIP",
  "FIN-APR-IRR",
  "FIN-FX-CARRY",
  "FIN-PROFIT",
  "FIN-DIVIDEND-TRAP",
  "FIN-INDEX-FEE",
  "FIN-EPS",
  "FIN-PE",
  "FIN-DIVERSIFY",
]);
export function hasBackupTransfer(id?: string | null) {
  return Boolean(id && reviewed.has(id));
}
