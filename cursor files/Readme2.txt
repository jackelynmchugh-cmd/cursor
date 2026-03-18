BITBURNER SCALABLE SYSTEM – STRUCTURE + STARTER SCAFFOLD

PURPOSE:
This document defines the FILE STRUCTURE, SCRIPT RESPONSIBILITIES, and BASE IMPLEMENTATIONS.
The system must remain modular, RAM-efficient, and under ~20 scripts.

--------------------------------------------------
FILE STRUCTURE
--------------------------------------------------

/core
  orchestrator.js
  registry.js
  ram-manager.js

/managers
  hack-manager.js
  stock-manager.js
  sleeve-manager.js
  work-manager.js
  faction-manager.js
  upgrade-manager.js
  purchase-manager.js
  pserv-manager.js
  unlock-manager.js
  darknet-manager.js
  hacknet-manager.js

/optional
  gang-manager.js
  corp-manager.js
  bladeburner-manager.js
  stanek-manager.js

/data
  registry.txt
  targets.txt

--------------------------------------------------
CORE DESIGN RULES
--------------------------------------------------

- ALL scripts must:
  - check if APIs exist before using them
  - fail gracefully
  - self-disable if not needed
  - read/write to registry

- NO duplicate script execution
- ALL logic must be stage-aware

--------------------------------------------------
STAGE SYSTEM
--------------------------------------------------

0 = MINIMAL
1 = BASIC
2 = ADVANCED
3 = MAX

--------------------------------------------------
STARTER IMPLEMENTATIONS
--------------------------------------------------

-------------------------
/core/registry.js
-------------------------
export function getState(ns) {
    const file = "/data/registry.txt";
    if (!ns.fileExists(file)) {
        const base = {
            stage: 0,
            unlocks: {},
            targets: [],
            activeScripts: []
        };
        ns.write(file, JSON.stringify(base), "w");
        return base;
    }
    return JSON.parse(ns.read(file));
}

export function setState(ns, state) {
    ns.write("/data/registry.txt", JSON.stringify(state), "w");
}

-------------------------
/core/ram-manager.js
-------------------------
export function getStage(ns) {
    const max = ns.getServerMaxRam("home");
    const used = ns.getServerUsedRam("home");
    const free = max - used;

    if (free < 8) return 0;
    if (free < 32) return 1;
    if (free < 128) return 2;
    return 3;
}

-------------------------
/core/orchestrator.js
-------------------------
import { getState, setState } from "/core/registry.js";
import { getStage } from "/core/ram-manager.js";

export async function main(ns) {
    while (true) {
        let state = getState(ns);
        state.stage = getStage(ns);

        setState(ns, state);

        run(ns, "/managers/unlock-manager.js");
        run(ns, "/managers/hack-manager.js");
        run(ns, "/managers/purchase-manager.js");
        run(ns, "/managers/upgrade-manager.js");
        run(ns, "/managers/pserv-manager.js");
        run(ns, "/managers/work-manager.js");
        run(ns, "/managers/faction-manager.js");
        run(ns, "/managers/hacknet-manager.js");
        run(ns, "/managers/darknet-manager.js");

        if (state.unlocks.stock) run(ns, "/managers/stock-manager.js");
        if (state.unlocks.sleeves) run(ns, "/managers/sleeve-manager.js");
        if (state.unlocks.gang) run(ns, "/optional/gang-manager.js");
        if (state.unlocks.corp) run(ns, "/optional/corp-manager.js");
        if (state.unlocks.bladeburner) run(ns, "/optional/bladeburner-manager.js");
        if (state.unlocks.stanek) run(ns, "/optional/stanek-manager.js");

        await ns.sleep(5000);
    }
}

function run(ns, script) {
    if (!ns.scriptRunning(script, "home")) {
        ns.run(script, 1);
    }
}

--------------------------------------------------
MANAGER BASE PATTERN (ALL SCRIPTS FOLLOW THIS)
--------------------------------------------------

import { getState, setState } from "/core/registry.js";

export async function main(ns) {
    while (true) {
        const state = getState(ns);

        if (!shouldRun(ns, state)) {
            await ns.sleep(5000);
            continue;
        }

        await execute(ns, state);

        await ns.sleep(getDelay(state));
    }
}

function shouldRun(ns, state) {
    return true;
}

async function execute(ns, state) {}

function getDelay(state) {
    return 5000;
}

--------------------------------------------------
UNLOCK MANAGER
--------------------------------------------------

import { getState, setState } from "/core/registry.js";

export async function main(ns) {
    let state = getState(ns);

    state.unlocks = {
        gang: ns.gang?.inGang() || false,
        corp: ns.corporation?.hasCorporation?.() || false,
        bladeburner: ns.bladeburner?.inBladeburner?.() || false,
        stanek: ns.stanek !== undefined,
        stock: ns.stock?.hasTIXAPIAccess?.() || false,
        sleeves: ns.sleeve !== undefined,
        darknet: ns.scan !== undefined
    };

    setState(ns, state);
}

--------------------------------------------------
HACK MANAGER (SIMPLE START)
--------------------------------------------------

import { getState } from "/core/registry.js";

export async function main(ns) {
    while (true) {
        const state = getState(ns);

        const target = "n00dles";

        if (state.stage === 0) {
            await ns.weaken(target);
        } else {
            await ns.hack(target);
        }

        await ns.sleep(1000);
    }
}

--------------------------------------------------
DARKNET MANAGER (STARTER)
--------------------------------------------------

import { getState, setState } from "/core/registry.js";

export async function main(ns) {
    while (true) {
        const state = getState(ns);

        if (!state.unlocks.darknet) {
            await ns.sleep(10000);
            continue;
        }

        const discovered = scanAll(ns);

        state.targets = discovered;
        setState(ns, state);

        await ns.sleep(30000);
    }
}

function scanAll(ns) {
    const visited = new Set();
    const stack = ["home"];

    while (stack.length > 0) {
        const server = stack.pop();
        if (visited.has(server)) continue;

        visited.add(server);

        const neighbors = ns.scan(server);
        for (const n of neighbors) {
            if (!visited.has(n)) stack.push(n);
        }
    }

    return Array.from(visited);
}

--------------------------------------------------
HACKNET MANAGER (STARTER)
--------------------------------------------------

export async function main(ns) {
    while (true) {
        if (!ns.hacknet) {
            await ns.sleep(10000);
            continue;
        }

        if (ns.hacknet.numNodes() === 0) {
            ns.hacknet.purchaseNode();
        }

        await ns.sleep(10000);
    }
}

--------------------------------------------------
PURCHASE MANAGER (STARTER)
--------------------------------------------------

export async function main(ns) {
    while (true) {
        if (!ns.hasTorRouter()) {
            if (ns.getServerMoneyAvailable("home") > 200000) {
                ns.purchaseTor();
            }
        }

        await ns.sleep(10000);
    }
}

--------------------------------------------------
STOCK MANAGER (SCAFFOLD)
--------------------------------------------------

export async function main(ns) {
    while (true) {
        if (!ns.stock?.hasTIXAPIAccess?.()) {
            await ns.sleep(15000);
            continue;
        }

        // expand logic based on API access

        await ns.sleep(5000);
    }
}

--------------------------------------------------
SLEEVE MANAGER (SCAFFOLD)
--------------------------------------------------

export async function main(ns) {
    while (true) {
        if (!ns.sleeve) {
            await ns.sleep(10000);
            continue;
        }

        const count = ns.sleeve.getNumSleeves();

        for (let i = 0; i < count; i++) {
            ns.sleeve.setToCommitCrime(i, "Mug");
        }

        await ns.sleep(10000);
    }
}

--------------------------------------------------
END INSTRUCTIONS FOR CODE AI
--------------------------------------------------

- Expand each manager with scaling logic
- Keep total script count under 20
- Do NOT split scripts unnecessarily
- Always check for unlocks before executing
- Use registry for coordination
- Optimize for RAM efficiency at all times
- Ensure system works across all BitNodes