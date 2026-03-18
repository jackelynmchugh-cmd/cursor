import { getState, setState, setTargets } from "/core/registry.js";

const LOOP_MS = 30000;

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

function programsOwned(ns) {
  const progs = {
    ssh: ns.fileExists("BruteSSH.exe", "home"),
    ftp: ns.fileExists("FTPCrack.exe", "home"),
    smtp: ns.fileExists("relaySMTP.exe", "home"),
    http: ns.fileExists("HTTPWorm.exe", "home"),
    sql: ns.fileExists("SQLInject.exe", "home"),
  };
  return { ...progs, count: Object.values(progs).filter(Boolean).length };
}

function tryRoot(ns, host, progs) {
  if (host === "home") return true;
  try {
    if (ns.hasRootAccess(host)) return true;
    const s = ns.getServer(host);
    if (s.numOpenPortsRequired > progs.count) return false;

    if (progs.ssh) try { ns.brutessh(host); } catch {}
    if (progs.ftp) try { ns.ftpcrack(host); } catch {}
    if (progs.smtp) try { ns.relaysmtp(host); } catch {}
    if (progs.http) try { ns.httpworm(host); } catch {}
    if (progs.sql) try { ns.sqlinject(host); } catch {}
    try { ns.nuke(host); } catch {}

    return ns.hasRootAccess(host);
  } catch {
    return false;
  }
}

function isMoneyTarget(ns, host) {
  try {
    const s = ns.getServer(host);
    return s.moneyMax > 0 && s.serverGrowth > 1 && !s.purchasedByPlayer;
  } catch {
    return false;
  }
}

function score(ns, host) {
  try {
    const max = ns.getServerMaxMoney(host);
    const ht = ns.getHackTime(host);
    const minSec = ns.getServerMinSecurityLevel(host);
    const growth = ns.getServerGrowth(host);
    return (max * (1 + growth / 100)) / Math.max(1, ht) / Math.max(1, minSec);
  } catch {
    return 0;
  }
}

export async function main(ns) {
  ns.disableLog("sleep");
  ns.disableLog("scan");

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;

    const progs = programsOwned(ns);
    const all = scanAll(ns);

    // Stage-based scan intensity: early keep it cheap.
    const maxHosts = stage === 0 ? 40 : stage === 1 ? 120 : 9999;
    const slice = all.slice(0, Math.min(all.length, maxHosts));

    const rooted = [];
    for (const h of slice) {
      if (tryRoot(ns, h, progs)) rooted.push(h);
    }

    const targets = rooted
      .filter((h) => isMoneyTarget(ns, h))
      .sort((a, b) => score(ns, b) - score(ns, a))
      .slice(0, stage <= 1 ? 5 : stage === 2 ? 12 : 25);

    // Feed hack-manager a ranked list (it will still choose).
    setTargets(ns, targets);
    setState(ns, { ...state, targets });

    await ns.sleep(LOOP_MS);
  }
}

