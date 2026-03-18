import { getState } from "/core/registry.js";

const LOOP_MS = 15000;

function hasSleeves(ns) {
  try {
    return !!ns.sleeve;
  } catch {
    return false;
  }
}

function canSingularity(ns) {
  try {
    return !!ns.singularity;
  } catch {
    return false;
  }
}

function assign(ns, i, stage, focus) {
  try {
    // Early: pure crime to bootstrap. Later: mix in training if hacking focus.
    if (stage <= 1) return ns.sleeve.setToCommitCrime(i, "Mug");

    if (focus === "hack") {
      const stats = ns.sleeve.getSleeveStats(i);
      if (stats.hacking < 50) {
        // Uni requires singularity; fallback to crime if not available.
        if (canSingularity(ns)) return ns.sleeve.setToUniversityCourse(i, "Rothman University", "Algorithms");
        return ns.sleeve.setToCommitCrime(i, "Larceny");
      }
      return ns.sleeve.setToCommitCrime(i, "Larceny");
    }

    // Stock/corp/gang nodes: keep crimes rolling until those managers exist.
    return ns.sleeve.setToCommitCrime(i, "Larceny");
  } catch {
    return false;
  }
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!hasSleeves(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const focus = state.focus?.income ?? "hack";

    let n = 0;
    try {
      n = ns.sleeve.getNumSleeves();
    } catch {
      n = 0;
    }

    for (let i = 0; i < n; i++) assign(ns, i, stage, focus);
    await ns.sleep(LOOP_MS);
  }
}

