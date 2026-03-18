import { getState } from "/core/registry.js";

const LOOP_MS = 5000;

function inBB(ns) {
  try {
    return !!ns.bladeburner?.inBladeburner?.();
  } catch {
    return false;
  }
}

function canDo(ns, type, name) {
  try {
    return (ns.bladeburner.getActionCountRemaining(type, name) ?? 1) > 0;
  } catch {
    return false;
  }
}

function success(ns, type, name) {
  try {
    const [min, max] = ns.bladeburner.getActionEstimatedSuccessChance(type, name);
    return (min + max) / 2;
  } catch {
    return 0;
  }
}

function staminaLow(ns) {
  try {
    const [cur, max] = ns.bladeburner.getStamina();
    return cur < max * 0.5;
  } catch {
    return false;
  }
}

function pickAction(ns, stage) {
  // Simple but robust:
  // - recover stamina when low
  // - do contracts/ops that have good success
  if (staminaLow(ns)) return { type: "General", name: "Hyperbolic Regeneration Chamber" };

  const contract = ["Tracking", "Bounty Hunter", "Retirement"].find((n) => canDo(ns, "Contracts", n));
  if (contract) {
    // Prefer highest success
    const opts = ["Tracking", "Bounty Hunter", "Retirement"].filter((n) => canDo(ns, "Contracts", n));
    opts.sort((a, b) => success(ns, "Contracts", b) - success(ns, "Contracts", a));
    return { type: "Contracts", name: opts[0] };
  }

  const ops = ["Investigation", "Undercover Operation", "Sting Operation", "Raid", "Stealth Retirement Operation", "Assassination"];
  const viable = ops.filter((n) => canDo(ns, "Operations", n) && success(ns, "Operations", n) > (stage >= 3 ? 0.6 : 0.75));
  if (viable.length) {
    viable.sort((a, b) => success(ns, "Operations", b) - success(ns, "Operations", a));
    return { type: "Operations", name: viable[0] };
  }

  return { type: "General", name: "Training" };
}

function trySkills(ns, stage) {
  try {
    const points = ns.bladeburner.getSkillPoints();
    if (points < 1) return;
    const order = ["Overclock", "Reaper", "Cloak", "Short-Circuit", "Digital Observer", "Tracer"];
    for (const s of order) {
      const cost = ns.bladeburner.getSkillUpgradeCost(s);
      if (cost <= points && (stage >= 3 || cost <= points * 0.5)) {
        ns.bladeburner.upgradeSkill(s);
        break;
      }
    }
  } catch {}
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!inBB(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;

    trySkills(ns, stage);
    const { type, name } = pickAction(ns, stage);
    try {
      ns.bladeburner.startAction(type, name);
    } catch {}

    await ns.sleep(LOOP_MS);
  }
}

