const REG_PATH = "/data/registry.txt";
const TARGETS_PATH = "/data/targets.txt";

function baseState(ns) {
  const player = safeGetPlayer(ns);
  const bn = typeof player?.bitNodeN === "number" ? player.bitNodeN : 0;
  const mults = safeGetBitNodeMultipliers(ns);

  return {
    version: "0.1.0",
    ts: Date.now(),
    stage: 0,
    bn,
    mults,
    ram: { total: 0, used: 0, free: 0 },
    budgets: {
      // Consumers should treat these as soft caps; each manager may refine locally.
      hacknet: 0.05,
      pserv: 0.12,
      programs: 0.08,
      stock: 0.15,
      corp: 0.10,
      gang: 0.08,
      reserve: 0.15,
    },
    reserves: {
      homeRamGb: 16, // hard reserve for QoL (tracker, orchestration, manual scripts)
    },
    unlocks: {
      singularity: false,
      stockTix: false,
      stock4S: false,
      sleeves: false,
      gang: false,
      corp: false,
      bladeburner: false,
      stanek: false,
      hacknet: true,
      darknetNav: false,
    },
    focus: {
      income: "hack", // hack|stock|corp|gang|bladeburner|mixed
      training: false,
    },
    active: {},
    failures: {},
    targets: [],
    darknet: {
      servers: {},
      sessions: {},
      stasis: [],
      lastProbe: 0,
    },
    pserv: {
      lastUpgradeTs: 0,
    },
  };
}

function safeGetPlayer(ns) {
  try {
    return ns.getPlayer?.();
  } catch {
    return null;
  }
}

function safeGetBitNodeMultipliers(ns) {
  try {
    const m = ns.getBitNodeMultipliers?.();
    if (!m) return {};
    // Keep registry small-ish; store the whole thing anyway (it’s not that large).
    return m;
  } catch {
    return {};
  }
}

export function getState(ns) {
  try {
    if (!ns.fileExists(REG_PATH, "home")) {
      const s = baseState(ns);
      ns.write(REG_PATH, JSON.stringify(s, null, 2), "w");
      return s;
    }
    const raw = ns.read(REG_PATH);
    if (!raw) {
      const s = baseState(ns);
      ns.write(REG_PATH, JSON.stringify(s, null, 2), "w");
      return s;
    }
    const parsed = JSON.parse(raw);
    return { ...baseState(ns), ...parsed };
  } catch {
    const s = baseState(ns);
    try {
      ns.write(REG_PATH, JSON.stringify(s, null, 2), "w");
    } catch {}
    return s;
  }
}

export function setState(ns, next) {
  const merged = { ...getState(ns), ...next, ts: Date.now() };
  ns.write(REG_PATH, JSON.stringify(merged, null, 2), "w");
}

export function getTargets(ns) {
  try {
    if (!ns.fileExists(TARGETS_PATH, "home")) return [];
    const raw = ns.read(TARGETS_PATH);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setTargets(ns, targets) {
  const safe = Array.isArray(targets) ? targets : [];
  ns.write(TARGETS_PATH, JSON.stringify(safe, null, 2), "w");
}

