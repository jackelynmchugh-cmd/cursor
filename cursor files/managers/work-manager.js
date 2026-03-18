import { getState } from "/core/registry.js";

const LOOP_MS = 8000;

function hasSingularity(ns) {
  try {
    return !!ns.singularity;
  } catch {
    return false;
  }
}

function shouldTrain(ns, state) {
  if (!hasSingularity(ns)) return false;
  const stage = state.stage ?? 0;
  if (stage === 0) return false;
  const player = ns.getPlayer?.();
  const hacking = player?.skills?.hacking ?? 0;
  // Keep it simple: train a bit if hacking is low.
  return hacking < (stage >= 3 ? 300 : stage === 2 ? 150 : 60);
}

function doCrime(ns, stage) {
  // Higher stage: higher-value crimes.
  const crime = stage >= 2 ? "Larceny" : "Mug";
  try {
    if (hasSingularity(ns)) return ns.singularity.commitCrime(crime, false);
  } catch {}
  return false;
}

function doTrain(ns) {
  try {
    return ns.singularity.universityCourse("Rothman University", "Algorithms", false);
  } catch {
    return false;
  }
}

export async function main(ns) {
  ns.disableLog("sleep");
  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;

    // If Singularity exists, keep a basic “train then crime” loop.
    if (shouldTrain(ns, state)) doTrain(ns);
    else doCrime(ns, stage);

    await ns.sleep(LOOP_MS);
  }
}

