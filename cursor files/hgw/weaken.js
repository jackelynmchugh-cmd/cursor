/** @param {NS} ns **/
export async function main(ns) {
  const [target, delayMs = 0] = ns.args;
  if (typeof target !== "string") return;
  const d = Number(delayMs) || 0;
  if (d > 0) await ns.sleep(d);
  await ns.weaken(target);
}

