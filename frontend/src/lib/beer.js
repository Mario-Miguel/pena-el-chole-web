// Shim: la lógica de cerveza vive en src/features/beer.
export {
  BEER_PRICE_KEY, GUESTS_ID, GUESTS_NAME, accountKey, memberIdFromKey,
  calculateAccounts, formatAmount,
} from "@/features/beer/logic";
export { loadBeerPrice, loadBeerAccounts, loadMyBeerAccount } from "@/features/beer/api";
