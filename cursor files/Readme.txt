BITBURNER SCALABLE AUTOMATION SYSTEM (V2.1)

GOAL:
Build a modular, RAM-efficient, self-scaling automation system that works across all BitNodes and adapts to progression, unlocks, and available RAM. The system must remain under ~20 scripts total.

--------------------------------------------------
CORE DESIGN PRINCIPLES
--------------------------------------------------

1. STAGED EXECUTION (CRITICAL)
- All scripts must support stages:
  0 = MINIMAL
  1 = BASIC
  2 = ADVANCED
  3 = MAX

- Stage determined by available RAM and progression
- Scripts must degrade gracefully when RAM is low
- Disable non-essential features first
- Never assume APIs or unlocks exist

2. CENTRAL ORCHESTRATOR
- One script controls all execution
- Starts/stops scripts dynamically
- Prevents duplicate execution
- Re-evaluates periodically

3. GLOBAL REGISTRY
- File-based or port-based shared state
- Tracks:
  - current stage
  - available RAM
  - unlocked systems
  - active scripts
  - current priorities

- All scripts must read/write to registry

4. FAILURE HANDLING
- No script should crash due to missing APIs or features
- Always check before calling functions
- Scripts must self-disable if not applicable

--------------------------------------------------
SCRIPT LIMIT
--------------------------------------------------

Maximum total scripts: ~18–20 (including all modules)

--------------------------------------------------
SCRIPT ARCHITECTURE
--------------------------------------------------

CORE (3)
- orchestrator.js
- registry.js
- ram-manager.js

INCOME / PROGRESSION (4)
- hack-manager.js
- stock-manager.js
- work-manager.js
- sleeve-manager.js

PROGRESSION SYSTEMS (6)
- faction-manager.js
- upgrade-manager.js
- purchase-manager.js
- pserv-manager.js
- unlock-manager.js
- darknet-manager.js

CONDITIONAL SYSTEMS (5)
- gang-manager.js
- corp-manager.js
- bladeburner-manager.js
- stanek-manager.js
- hacknet-manager.js

TOTAL: 18 scripts

--------------------------------------------------
SYSTEM RESPONSIBILITIES
--------------------------------------------------

DARKNET MANAGER (NEW – DISTINCT FROM PURCHASE MANAGER)

This script handles DARKNET NAVIGATION after unlocking the Darknet Navigator functionality.

Responsibilities:
- Detect if Darknet Navigator is available
- Scan and map darknet-connected servers
- Attempt access using available programs
- Prioritize:
  - high-value targets
  - faction-related servers
  - contract-rich servers

- Must:
  - Avoid redundant scans
  - Cache discovered servers
  - Integrate with hacking system

- Must NOT:
  - Conflict with hack-manager
  - Re-scan excessively (use cooldown or cache)

- Should scale:
  - Early: minimal scanning
  - Mid: expand reachable network
  - Late: full mapping + optimization

--------------------------------------------------
HACK MANAGER
--------------------------------------------------
- Early: basic hack/grow/weaken
- Mid: improved targeting
- Late: batching/distributed
- Must reduce complexity if RAM is low

--------------------------------------------------
STOCK MANAGER
--------------------------------------------------
- Modes:
  - No API: disabled
  - TIX only: basic trading
  - 4S only: prediction
  - 4S + forecast: optimized

- Must auto-detect capabilities
- Must not run if not profitable

--------------------------------------------------
SLEEVE MANAGER
--------------------------------------------------
- Supports multiple sleeves
- Assign tasks dynamically:
  - crime
  - faction work
  - training
- Purchases sleeves when available

--------------------------------------------------
WORK MANAGER
--------------------------------------------------
- Handles jobs and crimes
- Prioritizes based on needs
- Disables when obsolete

--------------------------------------------------
FACTION MANAGER
--------------------------------------------------
- Auto-join factions
- Track reputation
- Purchase augmentations
- Trigger installs intelligently

--------------------------------------------------
UPGRADE MANAGER
--------------------------------------------------
- Handles:
  - home RAM upgrades
  - core upgrades
  - augmentation install timing

--------------------------------------------------
PURCHASE MANAGER
--------------------------------------------------
- Handles TOR purchase
- Buys darknet programs
- Tracks owned programs
- Skips if already owned

--------------------------------------------------
PSERV MANAGER
--------------------------------------------------
- Buys and upgrades purchased servers
- Scales with income

--------------------------------------------------
UNLOCK MANAGER
--------------------------------------------------
Detects:
- gangs
- corporation
- bladeburner
- stanek
- stock APIs
- sleeves
- darknet navigator availability

Updates registry accordingly

--------------------------------------------------
GANG MANAGER (conditional)
--------------------------------------------------
- Runs only if unlocked
- Handles recruitment and tasks

--------------------------------------------------
CORP MANAGER (conditional)
--------------------------------------------------
- Runs only if unlocked
- Scales from startup to optimization

--------------------------------------------------
BLADEBURNER MANAGER (conditional)
--------------------------------------------------
- Runs only if unlocked
- Handles stamina, success chance, rank

--------------------------------------------------
STANEK MANAGER (conditional)
--------------------------------------------------
- Runs only if unlocked
- Handles fragment placement and charging

--------------------------------------------------
HACKNET MANAGER
--------------------------------------------------
- Buys nodes early
- Upgrades production mid/late
- Spends hashes intelligently:
  - money (early)
  - contracts
  - bladeburner boosts if active

--------------------------------------------------
DARKNET AND TOR
--------------------------------------------------

PURCHASE MANAGER:
- Buys TOR
- Buys programs

DARKNET MANAGER:
- Navigates darknet servers
- Maps and tracks them
- Feeds targets into hacking system

--------------------------------------------------
STAGE LOGIC (RAM BASED)
--------------------------------------------------

- <8GB free: MINIMAL
- <32GB free: BASIC
- <128GB free: ADVANCED
- >=128GB free: MAX

--------------------------------------------------
REGISTRY STRUCTURE
--------------------------------------------------

{
  "stage": 1,
  "ram": { "free": 32, "total": 64 },
  "incomeFocus": "hack|stock|corp",
  "unlocks": {
    "gang": false,
    "corp": false,
    "bladeburner": false,
    "stanek": false,
    "stock": false,
    "sleeves": false,
    "darknet": false
  },
  "activeScripts": []
}

--------------------------------------------------
ORCHESTRATION RULES
--------------------------------------------------

- Orchestrator runs continuously
- Re-evaluates every few seconds
- Starts/stops scripts based on:
  - stage
  - unlocks
  - usefulness

- Must not launch duplicate scripts

--------------------------------------------------
RAM EFFICIENCY RULES
--------------------------------------------------

- Prefer fewer multi-purpose scripts
- Avoid excessive workers
- Use shared utilities
- Use intelligent sleep intervals
- Reduce activity when idle

--------------------------------------------------
EXECUTION MODEL
--------------------------------------------------

- Prefer event-driven over polling
- Use registry or ports
- Scripts coordinate through shared state

--------------------------------------------------
CONSTRAINTS
--------------------------------------------------

- Must support all BitNodes
- Must support:
  - Singularity API
  - Sleeves
  - Darknet navigation
- Must not assume unlocks exist
- Must not crash due to missing features

--------------------------------------------------
END GOAL
--------------------------------------------------

A fully autonomous system that:
- Starts simple
- Scales with progression
- Adapts to BitNode mechanics
- Uses RAM efficiently
- Enables advanced systems only when viable
- Includes darknet exploration and integration
- Never crashes due to missing functionality