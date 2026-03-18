/** @param {NS} ns **/
export async function main(ns) {
  const [action, target] = ns.args;
  if (typeof action !== "string" || typeof target !== "string") return;

  if (action === "hack") await ns.hack(target);
  else if (action === "grow") await ns.grow(target);
  else if (action === "weaken") await ns.weaken(target);
}

