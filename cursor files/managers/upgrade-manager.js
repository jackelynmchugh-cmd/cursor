import { getState } from "/core/registry.js";

const LOOP_MS = 20000;

function hasSingularity(ns) {
  try {
    return !!ns.singularity;
  } catch {
    return false;
  }
}

function money(ns) {
  try {
    return ns.getServerMoneyAvailable("home");
  } catch {
    return 0;
  }
}

function upgradeBudgetFrac(stage, mults) {
  const hack = typeof mults?.ScriptHackMoney === "number" ? mults.ScriptHackMoney : 1;
  const base = stage === 1 ? 0.08 : stage === 2 ? 0.12 : 0.18;
  if (hack < 0.5) return Math.min(base, 0.10);
  return base;
}

function tryHomeUpgrades(ns, budget) {
  let did = false;
  try {
    // RAM is usually best ROI early.
    const ramCost = ns.singularity.getUpgradeHomeRamCost();
    if (Number.isFinite(ramCost) && ramCost > 0 && ramCost <= budget) {
      if (ns.singularity.upgradeHomeRam()) did = true;
    }
  } catch {}
  try {
    const coreCost = ns.singularity.getUpgradeHomeCoresCost();
    if (Number.isFinite(coreCost) && coreCost > 0 && coreCost <= budget) {
      if (ns.singularity.upgradeHomeCores()) did = true;
    }
  } catch {}
  return did;
}

function shouldInstall(ns, stage) {
  // Very conservative “auto install”:
  // - only at higher stages
  // - only when we have at least a few purchased augs
  try {
    if (stage < 3) return false;
    const purchased = ns.singularity.getOwnedAugmentations(true).length;
    const installed = ns.singularity.getOwnedAugmentations(false).length;
    const pending = Math.max(0, purchased - installed);
    return pending >= 8;
  } catch {
    return false;
  }
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!hasSingularity(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const mults = state.mults || {};

    if (stage >= 1) {
      const budget = money(ns) * upgradeBudgetFrac(stage, mults);
      tryHomeUpgrades(ns, budget);
    }

    if (shouldInstall(ns, stage)) {
      try {
        // Ensure orchestrator comes back automatically after reset.
        ns.singularity.installAugmentations("/core/orchestrator.js");
        return;
      } catch {}
    }

    await ns.sleep(LOOP_MS);
  }
}

