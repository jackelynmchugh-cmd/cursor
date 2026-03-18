import { getState } from "/core/registry.js";

const LOOP_MS = 6000;

function hasTix(ns) {
  try {
    return !!ns.stock?.hasTIXAPIAccess?.();
  } catch {
    return false;
  }
}

function has4S(ns) {
  try {
    return !!ns.stock?.has4SDataTIXAPI?.();
  } catch {
    return false;
  }
}

function budgetFrac(stage, mults) {
  const stock = typeof mults?.StockMarket === "number" ? mults.StockMarket : 1;
  const base = stage === 2 ? 0.10 : 0.18;
  if (stock < 0.5) return 0; // skip in nodes where stock is heavily nerfed
  return base;
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!hasTix(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const mults = state.mults || {};

    if (stage < 2) {
      await ns.sleep(LOOP_MS);
      continue;
    }

    if (!has4S(ns)) {
      // Without 4S forecasting, default to “off” (keeps system safe across nodes).
      await ns.sleep(LOOP_MS * 3);
      continue;
    }

    const symbols = ns.stock.getSymbols();
    const budget = ns.getServerMoneyAvailable("home") * budgetFrac(stage, mults);
    if (budget <= 0) {
      await ns.sleep(LOOP_MS * 3);
      continue;
    }

    // Sell losers / take profit: dump if forecast goes against us.
    for (const sym of symbols) {
      try {
        const fc = ns.stock.getForecast(sym);
        const [longShares, longAvg, shortShares, shortAvg] = ns.stock.getPosition(sym);

        if (longShares > 0 && fc < 0.52) ns.stock.sellStock(sym, longShares);
        if (shortShares > 0 && fc > 0.48) ns.stock.sellShort(sym, shortShares);
      } catch {}
    }

    // Buy best opportunities.
    let bestLong = null;
    let bestLongFc = 0;
    let bestShort = null;
    let bestShortFc = 1;

    for (const sym of symbols) {
      try {
        const fc = ns.stock.getForecast(sym);
        if (fc > bestLongFc) (bestLongFc = fc), (bestLong = sym);
        if (fc < bestShortFc) (bestShortFc = fc), (bestShort = sym);
      } catch {}
    }

    const buy = (sym, isShort) => {
      try {
        const price = ns.stock.getAskPrice(sym);
        const maxShares = ns.stock.getMaxShares(sym);
        const [longShares, , shortShares] = ns.stock.getPosition(sym);
        const owned = isShort ? shortShares : longShares;
        const canBuy = Math.max(0, maxShares - owned);
        const spend = Math.min(budget, ns.getServerMoneyAvailable("home") * 0.25);
        const shares = Math.floor(spend / Math.max(1, price));
        const qty = Math.max(0, Math.min(canBuy, shares));
        if (qty <= 0) return;
        if (isShort) ns.stock.buyShort(sym, qty);
        else ns.stock.buyStock(sym, qty);
      } catch {}
    };

    if (bestLong && bestLongFc > 0.58) buy(bestLong, false);
    if (bestShort && bestShortFc < 0.42) buy(bestShort, true);

    await ns.sleep(LOOP_MS);
  }
}

