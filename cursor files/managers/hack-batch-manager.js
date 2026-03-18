import { getState, getTargets, setState } from "/core/registry.js";

const HACK = "/hgw/hack.js";
const GROW = "/hgw/grow.js";
const WEAKEN = "/hgw/weaken.js";

const LOOP_MS = 1500;
const BATCH_SPACER_MS = 200; // distance between batch end-times
const ACTION_GAP_MS = 50; // intra-batch separation to avoid overlap

function hasFormulas(ns) {
  try {
    return !!ns.formulas?.hacking;
  } catch {
    return false;
  }
}

function allServers(ns) {
  const visited = new Set();
  const stack = ["home"];
  while (stack.length) {
    const cur = stack.pop();
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const n of ns.scan(cur)) if (!visited.has(n)) stack.push(n);
  }
  return [...visited];
}

function usableHosts(ns) {
  const all = allServers(ns);
  const nonHome = [];
  for (const h of all) {
    if (h === "home") continue;
    try {
      if (ns.hasRootAccess(h) && ns.getServerMaxRam(h) >= 2) nonHome.push(h);
    } catch {}
  }
  // Always include home last as a fallback pool.
  return [...nonHome, "home"];
}

function ensureFiles(ns, host) {
  if (host === "home") return true;
  try {
    return ns.scp([HACK, GROW, WEAKEN], host);
  } catch {
    return false;
  }
}

function homeFreeRam(ns, reserveGb) {
  const max = ns.getServerMaxRam("home");
  const used = ns.getServerUsedRam("home");
  return Math.max(0, max - used - Math.max(0, reserveGb));
}

function hostFreeRam(ns, host, reserveHomeGb) {
  const max = ns.getServerMaxRam(host);
  const used = ns.getServerUsedRam(host);
  const raw = Math.max(0, max - used);
  if (host !== "home") return raw;
  return homeFreeRam(ns, reserveHomeGb);
}

function threadCost(ns, script) {
  return ns.getScriptRam(script, "home") || 1.75;
}

function maxThreads(ns, host, script, reserveHomeGb) {
  const free = hostFreeRam(ns, host, reserveHomeGb);
  return Math.floor(free / threadCost(ns, script));
}

function pickTargets(ns, stage) {
  const reg = getTargets(ns).filter((t) => typeof t === "string");
  const scanned = scanMoneyTargets(ns);
  const base = reg.length ? reg : scanned;
  const unique = [];
  const seen = new Set();
  for (const t of base) if (!seen.has(t)) (seen.add(t), unique.push(t));
  if (unique.length === 0) return ["n00dles"];
  if (stage <= 1) return unique.slice(0, 1);
  if (stage === 2) return unique.slice(0, 3);
  return unique.slice(0, 8);
}

function scanMoneyTargets(ns) {
  const player = ns.getPlayer();
  return allServers(ns)
    .filter((h) => {
      if (h === "home") return false;
      try {
        const s = ns.getServer(h);
        return s.moneyMax > 0 && ns.hasRootAccess(h) && s.requiredHackingSkill <= player.skills.hacking;
      } catch {
        return false;
      }
    })
    .sort((a, b) => score(ns, b) - score(ns, a));
}

function score(ns, host) {
  try {
    const max = ns.getServerMaxMoney(host);
    const ht = ns.getHackTime(host);
    return max / Math.max(1, ht);
  } catch {
    return 0;
  }
}

function needsPrep(ns, target) {
  try {
    return (
      ns.getServerSecurityLevel(target) > ns.getServerMinSecurityLevel(target) + 0.5 ||
      ns.getServerMoneyAvailable(target) < ns.getServerMaxMoney(target) * 0.99
    );
  } catch {
    return true;
  }
}

function calcBatch(ns, target, pct, useFormulas) {
  const player = ns.getPlayer();
  const server = ns.getServer(target);
  // Assume server is (or will be) prepped.
  server.hackDifficulty = server.minDifficulty;
  server.moneyAvailable = server.moneyMax;

  let hackThreads = 0;
  let growThreads = 0;
  let w1 = 0;
  let w2 = 0;

  if (useFormulas) {
    const f = ns.formulas.hacking;
    const hackP = f.hackPercent(server, player);
    hackThreads = Math.max(1, Math.floor(pct / Math.max(1e-6, hackP)));
    const hackedFrac = Math.min(0.99, hackThreads * hackP);
    const growMult = 1 / Math.max(1e-6, 1 - hackedFrac);
    growThreads = Math.max(1, Math.ceil(f.growThreads(server, player, growMult)));
    // Security impacts
    const hackSec = ns.hackAnalyzeSecurity(hackThreads, target);
    const growSec = ns.growthAnalyzeSecurity(growThreads, target);
    w1 = Math.ceil((hackSec + growSec) / 0.05);
    w2 = 0;
  } else {
    // Fallback: low-quality estimates
    hackThreads = Math.max(1, Math.floor(pct / Math.max(1e-6, ns.hackAnalyze(target))));
    growThreads = Math.max(1, Math.ceil(ns.growthAnalyze(target, 1 / Math.max(1e-6, 1 - pct))));
    const hackSec = ns.hackAnalyzeSecurity(hackThreads, target);
    const growSec = ns.growthAnalyzeSecurity(growThreads, target);
    w1 = Math.ceil((hackSec + growSec) / 0.05);
    w2 = 0;
  }

  // Better weaken split: weaken after hack and after grow. We approximate 50/50.
  const totalW = Math.max(1, w1);
  w1 = Math.ceil(totalW / 2);
  w2 = Math.floor(totalW / 2);

  return { hackThreads, growThreads, w1, w2 };
}

function actionTimes(ns, target, useFormulas) {
  if (useFormulas) {
    const player = ns.getPlayer();
    const server = ns.getServer(target);
    server.hackDifficulty = server.minDifficulty;
    server.moneyAvailable = server.moneyMax;
    const f = ns.formulas.hacking;
    return {
      hack: f.hackTime(server, player),
      grow: f.growTime(server, player),
      weaken: f.weakenTime(server, player),
    };
  }
  return { hack: ns.getHackTime(target), grow: ns.getGrowTime(target), weaken: ns.getWeakenTime(target) };
}

function planDelays(times) {
  // We schedule so that:
  // W1 ends last, G ends just before W1, H ends just before G, W2 ends just after H (classic 4-step)
  const tW = times.weaken;
  const tG = times.grow;
  const tH = times.hack;

  const endW1 = tW;
  const endG = endW1 - ACTION_GAP_MS;
  const endH = endG - ACTION_GAP_MS;
  const endW2 = endH + ACTION_GAP_MS;

  return {
    w1: Math.max(0, endW1 - tW),
    g: Math.max(0, endG - tG),
    h: Math.max(0, endH - tH),
    w2: Math.max(0, endW2 - tW),
    batchTime: endW1,
  };
}

function scheduleOnHosts(ns, hosts, reserveHomeGb, target, threads, delays) {
  const orders = [
    { script: WEAKEN, t: threads.w1, delay: delays.w1 },
    { script: GROW, t: threads.growThreads, delay: delays.g },
    { script: HACK, t: threads.hackThreads, delay: delays.h },
    { script: WEAKEN, t: threads.w2, delay: delays.w2 },
  ];

  // Simple bin-pack: iterate orders and place threads on hosts.
  for (const o of orders) {
    let remaining = o.t;
    for (const host of hosts) {
      if (remaining <= 0) break;
      const maxT = maxThreads(ns, host, o.script, reserveHomeGb);
      if (maxT <= 0) continue;
      const runT = Math.min(remaining, maxT);
      const pid = ns.exec(o.script, host, runT, target, o.delay);
      if (pid !== 0) remaining -= runT;
    }
    if (remaining > 0) return false; // not enough RAM
  }
  return true;
}

async function prep(ns, hosts, reserveHomeGb, target) {
  // Prep loop: weaken to min, grow to max. Uses best-effort, no batching.
  const min = ns.getServerMinSecurityLevel(target);
  const maxMoney = ns.getServerMaxMoney(target);

  while (true) {
    const sec = ns.getServerSecurityLevel(target);
    const money = ns.getServerMoneyAvailable(target);
    if (sec <= min + 0.5 && money >= maxMoney * 0.99) return;

    const action = sec > min + 0.5 ? WEAKEN : GROW;
    // fire one wave across hosts
    for (const h of hosts) {
      const t = maxThreads(ns, h, action, reserveHomeGb);
      if (t > 0) ns.exec(action, h, t, target, 0);
    }
    await ns.sleep(2000);
  }
}

export async function main(ns) {
  ns.disableLog("sleep");
  ns.disableLog("scan");

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const reserveHomeGb = state.reserves?.homeRamGb ?? 16;
    const useFormulas = hasFormulas(ns);

    const hosts = usableHosts(ns);
    for (const h of hosts) ensureFiles(ns, h);

    const targets = pickTargets(ns, stage);
    setState(ns, { ...state, targets });

    for (const target of targets) {
      if (needsPrep(ns, target)) await prep(ns, hosts, reserveHomeGb, target);

      const times = actionTimes(ns, target, useFormulas);
      const delays = planDelays(times);

      // Stage-based hack percent. In late game you’ll want smaller pct with many overlapping batches.
      const pct = stage === 0 ? 0.02 : stage === 1 ? 0.05 : stage === 2 ? 0.08 : 0.10;
      const threads = calcBatch(ns, target, pct, useFormulas);

      // Try to launch as many batches as RAM allows.
      const maxBatches = stage <= 1 ? 1 : stage === 2 ? 3 : 8;
      let launched = 0;
      for (let i = 0; i < maxBatches; i++) {
        const ok = scheduleOnHosts(ns, hosts, reserveHomeGb, target, threads, delays);
        if (!ok) break;
        launched++;
        await ns.sleep(BATCH_SPACER_MS);
      }

      // Wait so we don't stack too fast on a single target.
      await ns.sleep(Math.max(LOOP_MS, delays.batchTime / Math.max(1, launched)));
    }

    await ns.sleep(LOOP_MS);
  }
}

