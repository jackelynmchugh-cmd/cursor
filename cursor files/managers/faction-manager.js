import { getState } from "/core/registry.js";

const LOOP_MS = 20000;

function hasSingularity(ns) {
  try {
    return !!ns.singularity;
  } catch {
    return false;
  }
}

function safeFactionInvites(ns) {
  try {
    return ns.singularity.checkFactionInvitations();
  } catch {
    return [];
  }
}

function safeJoin(ns, faction) {
  try {
    return ns.singularity.joinFaction(faction);
  } catch {
    return false;
  }
}

function safeWork(ns, faction, type) {
  try {
    return ns.singularity.workForFaction(faction, type, false);
  } catch {
    return false;
  }
}

function safeGetFactionRep(ns, faction) {
  try {
    return ns.singularity.getFactionRep(faction);
  } catch {
    return 0;
  }
}

function safeAugments(ns, faction) {
  try {
    return ns.singularity.getAugmentationsFromFaction(faction) || [];
  } catch {
    return [];
  }
}

function safeAugCost(ns, aug) {
  try {
    return ns.singularity.getAugmentationPrice(aug);
  } catch {
    return Infinity;
  }
}

function safeAugRep(ns, aug) {
  try {
    return ns.singularity.getAugmentationRepReq(aug);
  } catch {
    return Infinity;
  }
}

function safePurchaseAug(ns, faction, aug) {
  try {
    return ns.singularity.purchaseAugmentation(faction, aug);
  } catch {
    return false;
  }
}

function augIsUseful(aug) {
  // Basic filter to avoid buying fluff; keep it permissive.
  if (aug === "NeuroFlux Governor") return true;
  return true;
}

function repWorkType(stage) {
  if (stage <= 1) return "Hacking Contracts";
  if (stage === 2) return "Field Work";
  return "Security Work";
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!hasSingularity(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;

    for (const f of safeFactionInvites(ns)) safeJoin(ns, f);

    const factions = ns.getPlayer().factions || [];

    // Pick one faction to work for: the one with the lowest rep among those
    // where we can still buy something useful soon.
    let bestFaction = null;
    let bestScore = -Infinity;

    for (const f of factions) {
      const rep = safeGetFactionRep(ns, f);
      const augs = safeAugments(ns, f).filter(augIsUseful);
      if (augs.length === 0) continue;
      // Prefer factions where there exists an augmentation not yet owned and within reach.
      let needRep = Infinity;
      for (const aug of augs) {
        if (ns.singularity.getOwnedAugmentations(true).includes(aug)) continue;
        needRep = Math.min(needRep, safeAugRep(ns, aug));
      }
      if (!Number.isFinite(needRep)) continue;
      const score = -(needRep - rep); // closer to requirement is better
      if (score > bestScore) {
        bestScore = score;
        bestFaction = f;
      }
    }

    if (bestFaction) safeWork(ns, bestFaction, repWorkType(stage));

    // Purchase any affordable augments where rep is sufficient.
    const money = ns.getServerMoneyAvailable("home");
    for (const f of factions) {
      const rep = safeGetFactionRep(ns, f);
      for (const aug of safeAugments(ns, f)) {
        if (!augIsUseful(aug)) continue;
        if (ns.singularity.getOwnedAugmentations(true).includes(aug)) continue;
        const req = safeAugRep(ns, aug);
        if (rep < req) continue;
        const cost = safeAugCost(ns, aug);
        // Stage-based budget: avoid spending everything too early.
        const budgetFrac = stage === 1 ? 0.10 : stage === 2 ? 0.20 : 0.35;
        if (cost <= money * budgetFrac) safePurchaseAug(ns, f, aug);
      }
    }

    await ns.sleep(LOOP_MS);
  }
}

