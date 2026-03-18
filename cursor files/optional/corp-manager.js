import { getState } from "/core/registry.js";

const LOOP_MS = 12000;

function hasCorp(ns) {
  try {
    return !!ns.corporation?.hasCorporation?.();
  } catch {
    return false;
  }
}

function tryCreateCorp(ns, state) {
  // Requires singularity to create; orchestrator already gates on singularity.
  try {
    if (ns.corporation.hasCorporation()) return true;
    const money = ns.getServerMoneyAvailable("home");
    const want = 150e9; // default cost without seed money; may vary by node.
    if (money < want) return false;
    return ns.corporation.createCorporation("ScaleCorp", false);
  } catch {
    return false;
  }
}

function tryBootstrapAgriculture(ns) {
  try {
    const div = "Agri";
    const city = "Sector-12";

    const divisions = ns.corporation.getCorporation().divisions || [];
    if (!divisions.includes(div)) ns.corporation.expandIndustry("Agriculture", div);
    if (!ns.corporation.getDivision(div).cities.includes(city)) ns.corporation.expandCity(div, city);

    // Buy a warehouse and some cheap upgrades.
    if (!ns.corporation.hasWarehouse(div, city)) ns.corporation.purchaseWarehouse(div, city);
    if (ns.corporation.getUpgradeLevel("Smart Factories") < 1) ns.corporation.levelUpgrade("Smart Factories");
    if (ns.corporation.getUpgradeLevel("Smart Storage") < 1) ns.corporation.levelUpgrade("Smart Storage");

    // Hire a few employees.
    const office = ns.corporation.getOffice(div, city);
    while (office.employees < 3) ns.corporation.hireEmployee(div, city);

    // Simple role spread.
    ns.corporation.setAutoJobAssignment(div, city, "Operations", 1);
    ns.corporation.setAutoJobAssignment(div, city, "Engineer", 1);
    ns.corporation.setAutoJobAssignment(div, city, "Business", 1);

    // Sell everything.
    ns.corporation.sellMaterial(div, city, "Food", "MAX", "MP");
    ns.corporation.sellMaterial(div, city, "Plants", "MAX", "MP");

    return true;
  } catch {
    return false;
  }
}

function tryInvestment(ns, stage) {
  try {
    // Take early investments automatically, but only after some runway.
    const offer = ns.corporation.getInvestmentOffer();
    if (!offer) return false;
    const round = offer.round ?? 0;
    const funds = offer.funds ?? 0;

    const threshold =
      round === 1 ? (stage >= 2 ? 50e9 : 15e9) :
      round === 2 ? (stage >= 3 ? 2e12 : 800e9) :
      round === 3 ? 20e12 :
      Infinity;

    if (funds >= threshold) return ns.corporation.acceptInvestmentOffer();
  } catch {}
  return false;
}

export async function main(ns) {
  ns.disableLog("sleep");

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;

    // If we don't have corp yet, attempt creation (safe no-op if not enough cash).
    tryCreateCorp(ns, state);

    if (hasCorp(ns)) {
      tryBootstrapAgriculture(ns);
      tryInvestment(ns, stage);
    }

    await ns.sleep(LOOP_MS);
  }
}

