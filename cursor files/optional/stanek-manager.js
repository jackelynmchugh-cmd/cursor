import { getState } from "/core/registry.js";

const LOOP_MS = 10000;

function hasStanek(ns) {
  try {
    return !!ns.stanek;
  } catch {
    return false;
  }
}

function tryPlaceBasic(ns, stage) {
  // Minimal placement: if nothing is placed, place a small starter layout.
  try {
    const grid = ns.stanek.activeFragments();
    if (Array.isArray(grid) && grid.length > 0) return true;
  } catch {}

  try {
    // This is a simple 2x2-ish pattern that should fit most early grids.
    // If placement fails (grid too small), we just skip.
    const frags = ns.stanek.fragmentDefinitions();
    const booster = frags.find((f) => f.type === 18) || frags[0]; // 18 is often "booster"; fall back to any
    if (!booster) return false;

    const size = stage >= 3 ? 2 : 1;
    // Place at center-ish.
    ns.stanek.placeFragment(0, 0, 0, booster.id);
    if (size >= 2) ns.stanek.placeFragment(2, 0, 0, booster.id);
    return true;
  } catch {
    return false;
  }
}

function tryCharge(ns, stage) {
  try {
    const frags = ns.stanek.activeFragments();
    if (!Array.isArray(frags) || frags.length === 0) return;

    // Stage-based charging budget: keep it light early.
    const chargeCount = stage === 0 ? 1 : stage === 1 ? 2 : stage === 2 ? 4 : 6;
    for (let i = 0; i < chargeCount; i++) {
      const f = frags[i % frags.length];
      // chargeFragment is async in current API; fire-and-forget is fine here.
      void ns.stanek.chargeFragment(f.x, f.y);
    }
  } catch {}
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!hasStanek(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;

    tryPlaceBasic(ns, stage);
    tryCharge(ns, stage);

    await ns.sleep(LOOP_MS);
  }
}

