import { getState, getTargets } from "/core/registry.js";

const LOOP_MS = 1000;

function fmtBool(b) {
  return b ? "Y" : "n";
}

export async function main(ns) {
  ns.disableLog("sleep");
  try {
    ns.tail();
  } catch {}

  while (true) {
    const s = getState(ns);
    const t = getTargets(ns);
    const u = s.unlocks || {};
    const ram = s.ram || { total: 0, used: 0, free: 0 };
    const active = s.active || {};

    ns.clearLog();
    ns.print(`BitNode: ${s.bn ?? "?"}`);
    ns.print(`Stage: ${s.stage ?? 0}`);
    ns.print(`Focus: ${s.focus?.income ?? "hack"}`);
    ns.print(`RAM (net): ${ram.used.toFixed(1)} / ${ram.total.toFixed(1)} used (free ${ram.free.toFixed(1)})`);
    ns.print("");
    ns.print(`Unlocks: sing=${fmtBool(u.singularity)} stock=${fmtBool(u.stockTix)} 4s=${fmtBool(u.stock4S)} sleeves=${fmtBool(u.sleeves)} gang=${fmtBool(u.gang)} corp=${fmtBool(u.corp)} bb=${fmtBool(u.bladeburner)} stanek=${fmtBool(u.stanek)}`);
    ns.print("");
    ns.print(`Targets: ${(t || []).slice(0, 8).join(", ") || "(none)"}`);
    ns.print("");
    ns.print("Active modules:");
    for (const [k, v] of Object.entries(active)) {
      ns.print(`- ${k} (${v?.script ?? "?"})`);
    }

    await ns.sleep(LOOP_MS);
  }
}

