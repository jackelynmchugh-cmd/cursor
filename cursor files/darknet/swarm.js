import { getState, setState } from "/core/registry.js";
import { solveAndAuth } from "/darknet/auth-solver.js";

const LOOP_MS = 5000;

function ensureSelf(ns, host) {
  try {
    ns.scp([ns.getScriptName(), "/darknet/auth-solver.js", "/darknet/session-manager.js"], host);
  } catch {}
}

function markSeen(ns, host, details) {
  const s = getState(ns);
  const servers = { ...(s.darknet?.servers || {}) };
  const prev = servers[host] || {};
  servers[host] = {
    ...prev,
    modelId: details.modelId,
    lastSeen: Date.now(),
    online: !!details.isOnline,
  };
  setState(ns, { ...s, darknet: { ...(s.darknet || {}), servers } });
}

async function exploitLocal(ns, stage) {
  // Free RAM
  try {
    for (let i = 0; i < (stage >= 3 ? 6 : stage === 2 ? 3 : 1); i++) {
      await ns.dnet.memoryReallocation();
    }
  } catch {}

  // Open cache files
  try {
    const caches = ns.ls(ns.getHostname(), ".cache");
    for (const f of caches) {
      try {
        // openCache is sync in current API.
        ns.dnet.openCache(f);
      } catch {}
    }
  } catch {}

  // Phish for money/charisma (cheap early, more later)
  try {
    const reps = stage >= 3 ? 4 : stage === 2 ? 2 : 1;
    for (let i = 0; i < reps; i++) await ns.dnet.phishingAttack();
  } catch {}

  // Passive password discovery
  try {
    const host = ns.getHostname();
    const cap = await ns.dnet.packetCapture(host);
    const pw = cap?.password;
    if (typeof pw === "string") {
      // stash under this host if we didn't already
      const s = getState(ns);
      const servers = { ...(s.darknet?.servers || {}) };
      const e = servers[host] || {};
      if (!e.password) {
        servers[host] = { ...e, password: pw, lastSeen: Date.now(), online: true };
        setState(ns, { ...s, darknet: { ...(s.darknet || {}), servers } });
      }
    }
  } catch {}
}

async function maybeStasis(ns, stage) {
  if (stage < 3) return;
  try {
    const limit = ns.dnet.getStasisLinkLimit();
    const linked = ns.dnet.getStasisLinkedServers();
    if (linked.length >= limit) return;

    // Prefer stasis when server has lots of RAM / low instability.
    const inst = ns.dnet.getDarknetInstability();
    if (inst > 0.8) return;
    ns.dnet.setStasisLink(true);
  } catch {}
}

async function maybeMigrateNeighbors(ns, stage) {
  if (stage < 3) return;
  try {
    const neighbors = ns.dnet.probe();
    if (neighbors.length === 0) return;
    // If we’re stuck (no new servers recently), try nudging one neighbor to move.
    const s = getState(ns);
    const last = s.darknet?.lastProbe ?? 0;
    if (Date.now() - last < 60000) return;
    const target = neighbors[0];
    await ns.dnet.induceServerMigration(target);
  } catch {}
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!ns.dnet) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;

    // Record probe tick (helps migration heuristics)
    setState(ns, { ...state, darknet: { ...(state.darknet || {}), lastProbe: Date.now() } });

    const nearby = ns.dnet.probe();
    for (const host of nearby) {
      const details = ns.dnet.getServerAuthDetails(host);
      markSeen(ns, host, details);
      if (!details.isOnline) continue;
      if (!details.isConnectedToCurrentServer) continue;
      // Ensure we only propagate within darknet
      try {
        if (!ns.dnet.isDarknetServer(host)) continue;
      } catch {}

      const { ok } = await solveAndAuth(ns, host);
      if (!ok) continue;

      ensureSelf(ns, host);
      try {
        ns.exec(ns.getScriptName(), host, { preventDuplicates: true });
      } catch {}
    }

    await exploitLocal(ns, stage);
    await maybeStasis(ns, stage);
    await maybeMigrateNeighbors(ns, stage);

    await ns.sleep(LOOP_MS);
  }
}

