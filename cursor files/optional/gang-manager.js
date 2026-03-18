import { getState } from "/core/registry.js";

const LOOP_MS = 10000;

function inGang(ns) {
  try {
    return !!ns.gang?.inGang?.();
  } catch {
    return false;
  }
}

function tryRecruit(ns) {
  try {
    const names = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo", "lima"];
    for (const n of names) {
      if (ns.gang.recruitMember(n)) return true;
    }
  } catch {}
  return false;
}

function setTasks(ns, stage, focus) {
  try {
    const members = ns.gang.getMemberNames();
    for (const m of members) {
      const info = ns.gang.getMemberInformation(m);
      const wanted = ns.gang.getGangInformation().wantedLevel;

      // Early: prioritize respect to unlock more members.
      // If wanted too high, reduce.
      let task = "Train Combat";
      if (stage <= 1) task = "Mug People";
      else if (stage === 2) task = focus === "hack" ? "Cyberterrorism" : "Strongarm Civilians";
      else task = focus === "hack" ? "Terrorism" : "Human Trafficking";

      if (wanted > 50) task = "Vigilante Justice";

      // If stats are weak, train.
      const minStat = Math.min(info.str, info.def, info.dex, info.agi);
      if (minStat < (stage >= 3 ? 300 : stage === 2 ? 120 : 50)) task = "Train Combat";

      ns.gang.setMemberTask(m, task);
    }
  } catch {}
}

function buyGear(ns, stage) {
  if (stage < 2) return;
  try {
    const members = ns.gang.getMemberNames();
    const equip = ns.gang.getEquipmentNames();
    const money = ns.getServerMoneyAvailable("home");
    const budget = money * (stage === 2 ? 0.05 : 0.10);

    for (const m of members) {
      for (const e of equip) {
        const c = ns.gang.getEquipmentCost(e);
        if (c <= budget) ns.gang.purchaseEquipment(m, e);
      }
    }
  } catch {}
}

export async function main(ns) {
  ns.disableLog("sleep");
  if (!inGang(ns)) return;

  while (true) {
    const state = getState(ns);
    const stage = state.stage ?? 0;
    const focus = state.focus?.income ?? "hack";

    tryRecruit(ns);
    setTasks(ns, stage, focus);
    buyGear(ns, stage);

    await ns.sleep(LOOP_MS);
  }
}

