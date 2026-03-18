import { getState, setState } from "/core/registry.js";

function getAllServers(ns) {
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

function usableServer(ns, host) {
  if (host === "home") return true;
  try {
    return ns.hasRootAccess(host) && ns.getServerMaxRam(host) > 0;
  } catch {
    return false;
  }
}

export function getNetworkRam(ns) {
  const servers = getAllServers(ns).filter((h) => usableServer(ns, h));
  let total = 0;
  let used = 0;
  for (const h of servers) {
    try {
      total += ns.getServerMaxRam(h);
      used += ns.getServerUsedRam(h);
    } catch {}
  }
  const free = Math.max(0, total - used);
  return { total, used, free };
}

export function computeStageFromRam(freeGb) {
  if (freeGb < 8) return 0;
  if (freeGb < 32) return 1;
  if (freeGb < 128) return 2;
  return 3;
}

export function refreshRamAndStage(ns) {
  const state = getState(ns);
  const ram = getNetworkRam(ns);
  const stage = computeStageFromRam(ram.free);
  setState(ns, { ...state, ram, stage });
  return { ram, stage };
}

