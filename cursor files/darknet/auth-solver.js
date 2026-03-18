import { getState, setState } from "/core/registry.js";

function getCached(ns, host) {
  const s = getState(ns);
  return s.darknet?.servers?.[host]?.password ?? null;
}

function cache(ns, host, details, password) {
  const s = getState(ns);
  const servers = { ...(s.darknet?.servers || {}) };
  servers[host] = {
    password,
    modelId: details.modelId,
    lastSeen: Date.now(),
    online: details.isOnline,
  };
  setState(ns, { ...s, darknet: { ...(s.darknet || {}), servers } });
}

async function attempt(ns, host, password) {
  try {
    const res = await ns.dnet.authenticate(host, password);
    return !!res?.success;
  } catch {
    return false;
  }
}

function candidatesFromHint(details) {
  const hint = details.passwordHint ?? "";
  const data = details.data ?? "";
  // Keep this intentionally conservative: real model solving is game-content heavy;
  // we still leverage *documented mechanics* (length/format/hint+data) and allow packetCapture/heartbleed to fill the rest.
  const cands = [];
  if (details.modelId === "ZeroLogon") cands.push("");
  if (typeof hint === "string") {
    const trimmed = hint.trim();
    if (trimmed.length > 0 && trimmed.length <= 64) cands.push(trimmed);
  }
  if (typeof data === "string") {
    const trimmed = data.trim();
    if (trimmed.length > 0 && trimmed.length <= 64) cands.push(trimmed);
    // Sometimes hint data contains a quoted candidate.
    const m = trimmed.match(/"([^"]{1,64})"/);
    if (m?.[1]) cands.push(m[1]);
  }
  return [...new Set(cands)];
}

function* bruteCandidates(details, limit) {
  // Very small brute force only, based on declared format + length.
  const len = details.passwordLength ?? 0;
  const fmt = details.passwordFormat ?? "alphanumeric";
  if (!Number.isFinite(len) || len <= 0 || len > 6) return; // keep it bounded

  let alphabet = "";
  if (fmt === "numeric") alphabet = "0123456789";
  else if (fmt === "alphabetic") alphabet = "abcdefghijklmnopqrstuvwxyz";
  else if (fmt === "alphanumeric") alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  else return;

  const base = alphabet.length;
  const max = Math.min(limit, Math.pow(base, len));
  for (let i = 0; i < max; i++) {
    let x = i;
    let out = "";
    for (let p = 0; p < len; p++) {
      out = alphabet[x % base] + out;
      x = Math.floor(x / base);
    }
    yield out;
  }
}

export async function solveAndAuth(ns, host) {
  const details = ns.dnet.getServerAuthDetails(host);
  if (!details.isOnline || !details.isConnectedToCurrentServer) return { ok: false, password: null, details };
  if (details.hasSession) return { ok: true, password: getCached(ns, host), details };

  const cached = getCached(ns, host);
  if (cached !== null) {
    if (await attempt(ns, host, cached)) {
      cache(ns, host, details, cached);
      return { ok: true, password: cached, details };
    }
  }

  for (const cand of candidatesFromHint(details)) {
    if (await attempt(ns, host, cand)) {
      cache(ns, host, details, cand);
      return { ok: true, password: cand, details };
    }
    // Grab more signal after a failed attempt (peek mode is cheap).
    try {
      await ns.dnet.heartbleed(host, { peek: true });
    } catch {}
  }

  // Bounded brute force for easy schemas (small numeric/alphabetic/alphanumeric).
  try {
    const maxAttempts = 2000;
    let tried = 0;
    for (const cand of bruteCandidates(details, maxAttempts)) {
      if (await attempt(ns, host, cand)) {
        cache(ns, host, details, cand);
        return { ok: true, password: cand, details };
      }
      tried++;
      if (tried % 50 === 0) {
        try {
          await ns.dnet.heartbleed(host, { peek: true });
        } catch {}
      }
    }
  } catch {}

  // Fallback: packet capture can eventually surface passwords.
  try {
    const cap = await ns.dnet.packetCapture(host);
    const pw = cap?.password;
    if (typeof pw === "string" && (await attempt(ns, host, pw))) {
      cache(ns, host, details, pw);
      return { ok: true, password: pw, details };
    }
  } catch {}

  return { ok: false, password: null, details };
}

