import { getState, setState } from "/core/registry.js";

const LOOP_MS = 15000;

function connectIfKnown(ns, host) {
  const s = getState(ns);
  const entry = s.darknet?.servers?.[host];
  const password = entry?.password;
  if (typeof password !== "string") return false;
  try {
    const ok = ns.dnet.connectToSession(host, password);
    return !!ok;
  } catch {
    return false;
  }
}

function pruneOffline(ns) {
  const s = getState(ns);
  const servers = { ...(s.darknet?.servers || {}) };
  let changed = false;
  for (const [host, entry] of Object.entries(servers)) {
    try {
      const d = ns.dnet.getServerAuthDetails(host);
      servers[host] = { ...entry, lastSeen: Date.now(), online: !!d.isOnline, modelId: d.modelId ?? entry.modelId };
      if (!d.isOnline) {
        // Keep password, but mark offline; orchestrator/nav can decide to migrate.
        changed = true;
      }
    } catch {}
  }
  if (changed) setState(ns, { ...s, darknet: { ...(s.darknet || {}), servers } });
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!ns.dnet) return;

  while (true) {
    const s = getState(ns);
    const servers = Object.keys(s.darknet?.servers || {});
    for (const host of servers) connectIfKnown(ns, host);
    pruneOffline(ns);
    await ns.sleep(LOOP_MS);
  }
}

