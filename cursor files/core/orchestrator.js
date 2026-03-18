import { getState, setState } from "/core/registry.js";
import { refreshRamAndStage } from "/core/ram-manager.js";

const TICK_MS = 5000;
const RESTART_WINDOW_MS = 60_000;
const RESTART_LIMIT = 5;
const BACKOFF_MS = 120_000;

// Ordered by "most important per RAM" early.
const MODULES = [
  { name: "unlock", script: "/managers/unlock-manager.js", stageMin: 0, requires: () => true },
  { name: "budget", script: "/core/budget-manager.js", stageMin: 0, requires: () => true },
  { name: "hack", script: "/managers/hack-batch-manager.js", stageMin: 0, requires: () => true },
  { name: "contracts", script: "/managers/contract-manager.js", stageMin: 0, requires: () => true },
  { name: "work", script: "/managers/work-manager.js", stageMin: 0, requires: () => true },
  { name: "faction", script: "/managers/faction-manager.js", stageMin: 1, requires: (s) => s.unlocks.singularity },
  { name: "upgrade", script: "/managers/upgrade-manager.js", stageMin: 1, requires: (s) => s.unlocks.singularity },
  { name: "purchase", script: "/managers/purchase-manager.js", stageMin: 0, requires: (s) => s.unlocks.singularity },
  { name: "pserv", script: "/managers/pserv-manager.js", stageMin: 1, requires: () => true },
  { name: "hacknet", script: "/managers/hacknet-manager.js", stageMin: 0, requires: () => true },
  { name: "darknet", script: "/managers/darknet-manager.js", stageMin: 1, requires: () => true },
  { name: "dnet-session", script: "/darknet/session-manager.js", stageMin: 0, requires: (s) => s.unlocks.darknetNav },
  { name: "dnet-swarm", script: "/darknet/swarm.js", stageMin: 0, requires: (s) => s.unlocks.darknetNav },
  { name: "stock", script: "/managers/stock-manager.js", stageMin: 2, requires: (s) => s.unlocks.stockTix },
  { name: "sleeve", script: "/managers/sleeve-manager.js", stageMin: 2, requires: (s) => s.unlocks.sleeves },
  { name: "tracker", script: "/core/tracker.js", stageMin: 0, requires: () => true },
  { name: "gang", script: "/optional/gang-manager.js", stageMin: 2, requires: (s) => s.unlocks.gang },
  { name: "corp", script: "/optional/corp-manager.js", stageMin: 3, requires: (s) => s.unlocks.corp && s.unlocks.singularity },
  { name: "bladeburner", script: "/optional/bladeburner-manager.js", stageMin: 3, requires: (s) => s.unlocks.bladeburner && s.unlocks.singularity },
  { name: "stanek", script: "/optional/stanek-manager.js", stageMin: 3, requires: (s) => s.unlocks.stanek },
];

function ensureRunning(ns, script, name, active) {
  if (ns.scriptRunning(script, "home")) {
    active[name] = { script, host: "home", pid: active[name]?.pid ?? null, lastOk: Date.now() };
    return;
  }
  const pid = ns.run(script, 1);
  if (pid !== 0) active[name] = { script, host: "home", pid, lastStart: Date.now() };
}

function ensureStopped(ns, script, name, active) {
  if (!ns.scriptRunning(script, "home")) {
    delete active[name];
    return;
  }
  ns.scriptKill(script, "home");
  delete active[name];
}

export async function main(ns) {
  ns.disableLog("sleep");
  ns.disableLog("getServerMaxRam");
  ns.disableLog("getServerUsedRam");
  ns.disableLog("scan");

  while (true) {
    refreshRamAndStage(ns);
    const state = getState(ns);
    const active = { ...(state.active || {}) };
    const failures = { ...(state.failures || {}) };

    for (const m of MODULES) {
      const should =
        state.stage >= m.stageMin &&
        safeReq(m.requires, state) &&
        hasScript(ns, m.script);

      if (should) {
        if (isBackedOff(failures, m.name)) {
          ensureStopped(ns, m.script, m.name, active);
        } else {
          const wasRunning = ns.scriptRunning(m.script, "home");
          ensureRunning(ns, m.script, m.name, active);
          const nowRunning = ns.scriptRunning(m.script, "home");
          if (!wasRunning && nowRunning) recordStart(failures, m.name);
          if (wasRunning && !nowRunning) recordCrash(failures, m.name);
        }
      }
      else ensureStopped(ns, m.script, m.name, active);
    }

    setState(ns, { ...state, active, failures });
    await ns.sleep(TICK_MS);
  }
}

function recordStart(failures, name) {
  const f = failures[name] || { starts: [] };
  const now = Date.now();
  const starts = (f.starts || []).filter((t) => now - t < RESTART_WINDOW_MS);
  starts.push(now);
  const backoffUntil = starts.length >= RESTART_LIMIT ? now + BACKOFF_MS : f.backoffUntil;
  failures[name] = { ...f, starts, backoffUntil, lastStart: now };
}

function recordCrash(failures, name) {
  const f = failures[name] || {};
  failures[name] = { ...f, lastCrash: Date.now() };
}

function isBackedOff(failures, name) {
  const until = failures?.[name]?.backoffUntil ?? 0;
  return Date.now() < until;
}

function safeReq(fn, state) {
  try {
    return fn(state);
  } catch {
    return false;
  }
}

function hasScript(ns, path) {
  try {
    return ns.fileExists(path, "home");
  } catch {
    return true; // be permissive; fileExists should exist anyway
  }
}

