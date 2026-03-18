import { getState, setState } from "/core/registry.js";

const LOOP_MS = 10000;

function clamp01(x) {
  if (!Number.isFinite(x)) return 0;
  return Math.max(0, Math.min(1, x));
}

function computeBudgets(state) {
  const stage = state.stage ?? 0;
  const m = state.mults || {};
  const hack = typeof m.ScriptHackMoney === "number" ? m.ScriptHackMoney : 1;
  const stock = typeof m.StockMarket === "number" ? m.StockMarket : 1;
  const corp = typeof m.CorporationValuation === "number" ? m.CorporationValuation : 1;

  // Base allocations by stage
  let budgets = {
    hacknet: stage === 0 ? 0.02 : stage === 1 ? 0.04 : stage === 2 ? 0.05 : 0.06,
    pserv: stage <= 0 ? 0.0 : stage === 1 ? 0.10 : stage === 2 ? 0.14 : 0.18,
    programs: stage === 0 ? 0.03 : stage === 1 ? 0.06 : stage === 2 ? 0.08 : 0.10,
    stock: stage < 2 ? 0.0 : stage === 2 ? 0.10 : 0.18,
    corp: stage < 3 ? 0.0 : 0.12,
    gang: stage < 2 ? 0.0 : 0.08,
    reserve: stage === 0 ? 0.20 : 0.15,
  };

  // BitNode-aware dampening
  if (hack < 0.5) {
    budgets.hacknet = Math.min(budgets.hacknet, 0.04);
    budgets.pserv = Math.min(budgets.pserv, 0.12);
    budgets.reserve = Math.max(budgets.reserve, 0.20);
  }
  if (stock < 0.7) budgets.stock = 0.0;
  if (corp < 0.7) budgets.corp = 0.0;

  // Normalize down if sum > 1 (keep reserve intact first)
  const keep = clamp01(budgets.reserve);
  const restKeys = Object.keys(budgets).filter((k) => k !== "reserve");
  const restSum = restKeys.reduce((acc, k) => acc + clamp01(budgets[k]), 0);
  const total = keep + restSum;
  if (total > 1) {
    const scale = (1 - keep) / Math.max(1e-9, restSum);
    for (const k of restKeys) budgets[k] = clamp01(budgets[k]) * scale;
    budgets.reserve = keep;
  } else {
    for (const k of Object.keys(budgets)) budgets[k] = clamp01(budgets[k]);
  }

  return budgets;
}

export async function main(ns) {
  ns.disableLog("sleep");
  while (true) {
    const state = getState(ns);
    const budgets = computeBudgets(state);
    setState(ns, { ...state, budgets });
    await ns.sleep(LOOP_MS);
  }
}

