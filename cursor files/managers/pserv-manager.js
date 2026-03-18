import { getState, setState } from "/core/registry.js";

const LOOP_MS = 20000;
const UPGRADE_COOLDOWN_MS = 5 * 60 * 1000;

function money(ns) {
  try {
    return ns.getServerMoneyAvailable("home");
  } catch {
    return 0;
  }
}

function maxPurchased(ns) {
  try {
    return ns.getPurchasedServerLimit();
  } catch {
    return 0;
  }
}

function existing(ns) {
  try {
    return ns.getPurchasedServers();
  } catch {
    return [];
  }
}

function desiredNames(ns) {
  const limit = maxPurchased(ns);
  const res = [];
  for (let i = 0; i < limit; i++) res.push(`pserv-${i}`);
  return res;
}

function firstMissingName(want, haveSet) {
  for (const n of want) if (!haveSet.has(n)) return n;
  return null;
}

function budgetFrac(stage, mults) {
  const hack = typeof mults?.ScriptHackMoney === "number" ? mults.ScriptHackMoney : 1;
  const base = stage === 0 ? 0 : stage === 1 ? 0.08 : stage === 2 ? 0.12 : 0.18;
  if (hack < 0.5) return Math.min(base, 0.10);
  return base;
}

function nextRamGoal(stage) {
  if (stage === 1) return 16;
  if (stage === 2) return 64;
  if (stage >= 3) return 256;
  return 0;
}

function pickAffordableRam(ns, targetRam, budget) {
  // Find highest power-of-two RAM <= targetRam that fits budget.
  let ram = 2;
  while (ram * 2 <= targetRam) ram *= 2;
  for (let r = ram; r >= 2; r /= 2) {
    const cost = ns.getPurchasedServerCost(r);
    if (cost <= budget) return r;
  }
  return 0;
}

export async function main(ns) {
  ns.disableLog("sleep");

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const mults = state.mults || {};

    if (stage < 1) {
      await ns.sleep(LOOP_MS);
      continue;
    }

    const frac = state.budgets?.pserv ?? budgetFrac(stage, mults);
    const budget = money(ns) * frac;
    const limit = maxPurchased(ns);
    const have = existing(ns);
    const haveSet = new Set(have);

    const goal = nextRamGoal(stage);
    const buyRam = pickAffordableRam(ns, goal, budget);

    if (buyRam > 0 && have.length < limit) {
      const name = firstMissingName(desiredNames(ns), haveSet);
      if (!name) {
        await ns.sleep(LOOP_MS);
        continue;
      }
      try {
        ns.purchaseServer(name, buyRam);
      } catch {}
    } else if (buyRam > 0 && have.length === limit) {
      // Upgrade weakest server if it’s significantly smaller than the goal.
      const lastUp = state.pserv?.lastUpgradeTs ?? 0;
      if (Date.now() - lastUp < UPGRADE_COOLDOWN_MS) {
        await ns.sleep(LOOP_MS);
        continue;
      }
      let weakest = null;
      let weakestRam = Infinity;
      for (const h of have) {
        const r = ns.getServerMaxRam(h);
        if (r < weakestRam) {
          weakestRam = r;
          weakest = h;
        }
      }
      if (weakest && weakestRam < buyRam) {
        const replCost = ns.getPurchasedServerCost(buyRam);
        if (replCost <= budget) {
          try {
            // Only replace if it’s idle to avoid disrupting other tasks.
            if (ns.ps(weakest).length === 0) {
              ns.deleteServer(weakest);
              ns.purchaseServer(weakest, buyRam);
              try {
                const next = getState(ns);
                setState(ns, { ...next, pserv: { ...(next.pserv || {}), lastUpgradeTs: Date.now() } });
              } catch {}
            }
          } catch {}
        }
      }
    }

    await ns.sleep(LOOP_MS);
  }
}

