import { getState, setState } from "/core/registry.js";

function hasSingularity(ns) {
  try {
    return !!ns.singularity;
  } catch {
    return false;
  }
}

function safeBitNodeMultipliers(ns) {
  try {
    return ns.getBitNodeMultipliers?.() ?? {};
  } catch {
    return {};
  }
}

function recommendIncomeFocus(state) {
  const m = state.mults || {};
  // Defaults that work "well enough" across nodes:
  // - If hack income is heavily nerfed, bias toward other systems once unlocked.
  // - If corp is buffed, allow corp focus (still requires singularity/corp unlock).
  const hack = typeof m.ScriptHackMoney === "number" ? m.ScriptHackMoney : 1;
  const stock = typeof m.StockMarket === "number" ? m.StockMarket : 1;
  const corp = typeof m.CorporationValuation === "number" ? m.CorporationValuation : 1;

  if (corp >= 1.5) return "corp";
  if (stock >= 1.2 && hack <= 0.5) return "stock";
  return "hack";
}

export async function main(ns) {
  const state = getState(ns);
  const mults = safeBitNodeMultipliers(ns);

  const hasTor = (() => {
    try {
      return ns.hasTorRouter?.() ?? false;
    } catch {
      return false;
    }
  })();
  const hasNavigator = (() => {
    try {
      return ns.fileExists?.("DarkscapeNavigator.exe", "home") ?? false;
    } catch {
      return false;
    }
  })();
  const hasDnet = (() => {
    try {
      return !!ns.dnet;
    } catch {
      return false;
    }
  })();

  const unlocks = {
    singularity: hasSingularity(ns),
    stockTix: !!ns.stock?.hasTIXAPIAccess?.(),
    stock4S: !!ns.stock?.has4SDataTIXAPI?.(),
    sleeves: !!ns.sleeve,
    gang: !!ns.gang?.inGang?.(),
    corp: !!ns.corporation?.hasCorporation?.(),
    bladeburner: !!ns.bladeburner?.inBladeburner?.(),
    stanek: !!ns.stanek,
    hacknet: !!ns.hacknet,
    darknetNav: hasDnet && hasTor && hasNavigator,
  };

  const focus = { ...(state.focus || {}) };
  focus.income = recommendIncomeFocus({ ...state, mults });

  setState(ns, { ...state, mults, unlocks, focus });

  // This manager is polled by orchestrator, so it can just exit.
}

