import { solve } from "/contracts/solvers.js";

const LOOP_MS = 60000;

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

function listContracts(ns, host) {
  try {
    return ns.ls(host, ".cct") || [];
  } catch {
    return [];
  }
}

export async function main(ns) {
  ns.disableLog("sleep");
  ns.disableLog("scan");
  ns.disableLog("ls");

  while (true) {
    const servers = scanAll(ns);
    for (const host of servers) {
      for (const file of listContracts(ns, host)) {
        try {
          const type = ns.codingcontract.getContractType(file, host);
          const data = ns.codingcontract.getData(file, host);
          const ans = solve(type, data);
          if (ans === null || ans === undefined) continue;
          const ok = ns.codingcontract.attempt(ans, file, host, { returnReward: true });
          if (ok) ns.print(`[CCT] ${host}/${file} ${type} => ${ok}`);
          else ns.print(`[CCT] ${host}/${file} ${type} => failed`);
        } catch (e) {
          ns.print(`[CCT] error ${host}/${file}: ${String(e)}`);
        }
        await ns.sleep(10);
      }
    }
    await ns.sleep(LOOP_MS);
  }
}

