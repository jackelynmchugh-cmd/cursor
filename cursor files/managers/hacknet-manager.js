import { getState } from "/core/registry.js";

const LOOP_MS = 10000;

function canHacknet(ns) {
  try {
    return !!ns.hacknet;
  } catch {
    return false;
  }
}

function spendHashes(ns, state) {
  if (!ns.hacknet?.hashCost) return;
  const focus = state.focus?.income ?? "hack";

  // Cheap “good enough” spending:
  // - early: sell for money to bootstrap
  // - if bladeburner focus and API exists: spend on bladeburner
  try {
    const hashes = ns.hacknet.numHashes();
    if (hashes < 4) return;

    const canBB = !!ns.bladeburner && focus === "bladeburner";

    const trySpend = (upgrade) => {
      try {
        const c = ns.hacknet.hashCost(upgrade);
        if (hashes >= c) return ns.hacknet.spendHashes(upgrade);
      } catch {}
      return false;
    };

    if (canBB) {
      if (trySpend("Exchange for Bladeburner Rank")) return;
      if (trySpend("Exchange for Bladeburner SP")) return;
    }

    // Otherwise money is always useful.
    trySpend("Sell for Money");
  } catch {}
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!canHacknet(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const mults = state.mults || {};

    const budgetFrac = state.budgets?.hacknet ?? (stage === 0 ? 0.02 : stage === 1 ? 0.04 : stage === 2 ? 0.06 : 0.08);
    const budget = ns.getServerMoneyAvailable("home") * budgetFrac;

    // Buy at least 1 node.
    try {
      if (ns.hacknet.numNodes() === 0 && ns.hacknet.getPurchaseNodeCost() <= budget) {
        ns.hacknet.purchaseNode();
      }
    } catch {}

    // Greedy “best affordable upgrade” loop with a hard cap per tick.
    for (let i = 0; i < 10; i++) {
      let best = null;
      let bestCost = Infinity;

      try {
        const n = ns.hacknet.numNodes();
        for (let idx = 0; idx < n; idx++) {
          const lc = ns.hacknet.getLevelUpgradeCost(idx, 1);
          const rc = ns.hacknet.getRamUpgradeCost(idx, 1);
          const cc = ns.hacknet.getCoreUpgradeCost(idx, 1);

          if (Number.isFinite(lc) && lc < bestCost) best = { t: "level", idx, cost: lc }, (bestCost = lc);
          if (Number.isFinite(rc) && rc < bestCost) best = { t: "ram", idx, cost: rc }, (bestCost = rc);
          if (Number.isFinite(cc) && cc < bestCost) best = { t: "core", idx, cost: cc }, (bestCost = cc);
        }

        const pc = ns.hacknet.getPurchaseNodeCost();
        if (Number.isFinite(pc) && pc < bestCost && ns.hacknet.numNodes() < ns.hacknet.maxNumNodes()) {
          best = { t: "purchase", cost: pc };
          bestCost = pc;
        }
      } catch {
        break;
      }

      if (!best || best.cost > budget) break;

      try {
        if (best.t === "purchase") ns.hacknet.purchaseNode();
        else if (best.t === "level") ns.hacknet.upgradeLevel(best.idx, 1);
        else if (best.t === "ram") ns.hacknet.upgradeRam(best.idx, 1);
        else if (best.t === "core") ns.hacknet.upgradeCore(best.idx, 1);
      } catch {
        break;
      }
    }

    spendHashes(ns, state);
    await ns.sleep(LOOP_MS);
  }
}

