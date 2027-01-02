import "server-only";
import { loadShop } from "@/lib/shop/load";

// A shop's parts show in a shop's account only (the owner's rule, 31 December
// 2026): an admin, and a club ticked Ski labels, had them on personal wax jobs.

/** May this account make ski labels: a shop also ticked Ski labels on Admin → Each account. */
export const mayUseLabels = async (): Promise<boolean> => (await loadShop())?.labels === true;

/** May this account keep customer and transaction numbers, and search and download by them: any shop. */
export const mayUseNumbers = async (): Promise<boolean> => (await loadShop()) !== null;
