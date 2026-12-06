// Movido a src/features/finance/logic.ts. Se re-exporta para el código viejo.
export {
  toNum, fmt, FINANCE_CATEGORIES, categoryLabel, calcIncome, calcExpenses, calcBalance,
  groupByCategory, budgetTotals, calcTicketLine, calcTicketTotals,
} from "@/features/finance/logic";
