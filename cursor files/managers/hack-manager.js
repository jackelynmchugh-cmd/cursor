import { getState, setState, getTargets, setTargets } from "/core/registry.js";

const WORKER = "/managers/hgw-worker.js";
const LOOP_MS = 2500;

function scanAll(ns) {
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
  return scanAll(ns).filter((h) => {
    if (h === "home") return true;
    try {
      return ns.hasRootAccess(h) && ns.getServerMaxRam(h) >= 2;
    } catch {
      return false;
    }
  });
}

function hackableTargets(ns) {
  const player = ns.getPlayer();
  return scanAll(ns)
    .filter((h) => {
      if (h === "home") return false;
      try {
        const s = ns.getServer(h);
        return (
          s.moneyMax > 0 &&
          s.requiredHackingSkill <= player.skills.hacking &&
          ns.hasRootAccess(h)
        );
      } catch {
        return false;
      }
    })
    .sort((a, b) => score(ns, b) - score(ns, a));
}

function score(ns, host) {
  try {
    const max = ns.getServerMaxMoney(host);
    const minSec = ns.getServerMinSecurityLevel(host);
    const ht = ns.getHackTime(host);
    // Simple, stable heuristic: more money, faster, lower minsec.
    return (max / Math.max(1, ht)) / Math.max(1, minSec);
  } catch {
    return 0;
  }
}

function desiredThreadsForHost(ns, host) {
  const max = ns.getServerMaxRam(host);
  const used = ns.getServerUsedRam(host);
  const free = Math.max(0, max - used);
  const per = ns.getScriptRam(WORKER, "home") || 1.75;
  return Math.floor(free / per);
}

function ensureWorkerOnHost(ns, host) {
  if (host === "home") return true;
  try {
    if (ns.fileExists(WORKER, host)) return true;
    return ns.scp(WORKER, host);
  } catch {
    return false;
  }
}

function pickTarget(ns, stage) {
  const fromRegistry = getTargets(ns).filter((t) => typeof t === "string");
  const scanned = hackableTargets(ns);
  const targets = fromRegistry.length ? fromRegistry : scanned;
  if (targets.length === 0) return "n00dles";

  // Early stages: bias to very low security / fast servers.
  if (stage <= 1) return targets[0];

  // Later stages: allow slightly slower higher money targets by score.
  return targets[0];
}

function chooseAction(ns, target, stage) {
  try {
    const sec = ns.getServerSecurityLevel(target);
    const min = ns.getServerMinSecurityLevel(target);
    const money = ns.getServerMoneyAvailable(target);
    const max = ns.getServerMaxMoney(target);

    const secSlack = stage === 0 ? 10 : stage === 1 ? 5 : 2;
    const moneyFrac = stage <= 1 ? 0.6 : 0.85;

    if (sec > min + secSlack) return "weaken";
    if (money < max * moneyFrac) return "grow";
    return stage === 0 ? "weaken" : "hack";
  } catch {
    return "weaken";
  }
}

function launch(ns, host, threads, action, target) {
  if (threads <= 0) return 0;
  try {
    // Avoid spamming multiple actions on same host; if anything of ours is running, skip.
    if (ns.ps(host).some((p) => p.filename === WORKER)) return 0;
    return ns.exec(WORKER, host, threads, action, target);
  } catch {
    return 0;
  }
}

export async function main(ns) {
  // Deprecated: replaced by /managers/hack-batch-manager.js, kept as a no-op for compatibility.
  ns.tprint("hack-manager.js is deprecated. Use /managers/hack-batch-manager.js (started by orchestrator).");
}

