import { getState } from "/core/registry.js";

const LOOP_MS = 15000;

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

function buyTor(ns, budgetFrac) {
  try {
    if (ns.hasTorRouter()) return false;
    const cost = 200000;
    if (money(ns) < cost / Math.max(0.01, budgetFrac)) return false;
    return ns.purchaseTor();
  } catch {
    return false;
  }
}

function darkwebPrograms() {
  // Ordered by "unlock impact" early.
  return [
    "BruteSSH.exe",
    "FTPCrack.exe",
    "relaySMTP.exe",
    "HTTPWorm.exe",
    "SQLInject.exe",
    "DeepscanV1.exe",
    "DeepscanV2.exe",
    "ServerProfiler.exe",
    "AutoLink.exe",
    "Formulas.exe",
  ];
}

function programBudgetFrac(stage, mults) {
  // More conservative when hacking money is nerfed.
  const hack = typeof mults?.ScriptHackMoney === "number" ? mults.ScriptHackMoney : 1;
  const base = stage === 0 ? 0.02 : stage === 1 ? 0.05 : stage === 2 ? 0.08 : 0.12;
  if (hack < 0.5) return Math.min(base, 0.06);
  return base;
}

function shouldAttemptProgram(stage, prog) {
  if (stage === 0) return ["BruteSSH.exe"].includes(prog);
  if (stage === 1) return ["BruteSSH.exe", "FTPCrack.exe", "relaySMTP.exe"].includes(prog);
  if (stage === 2) return true;
  return true;
}

function buyPrograms(ns, stage, mults) {
  const budgetFrac = programBudgetFrac(stage, mults);
  let boughtAny = false;

  for (const prog of darkwebPrograms()) {
    try {
      if (!shouldAttemptProgram(stage, prog)) continue;
      if (ns.fileExists(prog, "home")) continue;
      const cost = ns.singularity.getDarkwebProgramCost(prog);
      if (!Number.isFinite(cost) || cost <= 0) continue;
      if (money(ns) < cost / Math.max(0.01, budgetFrac)) continue;
      if (ns.singularity.purchaseProgram(prog)) boughtAny = true;
    } catch {}
  }
  return boughtAny;
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!hasSingularity(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const mults = state.mults || {};
    const budgets = state.budgets || {};

    // TOR is cheap; buy as soon as we can without going broke.
    buyTor(ns, Math.min(stage === 0 ? 0.02 : 0.05, budgets.programs ?? 0.08));

    if (ns.hasTorRouter()) buyPrograms(ns, stage, mults);

    await ns.sleep(LOOP_MS);
  }
}

