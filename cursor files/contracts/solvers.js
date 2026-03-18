export function solve(type, data) {
  switch (type) {
    case "Find Largest Prime Factor":
      return largestPrimeFactor(data);
    case "Total Ways to Sum":
      return totalWaysToSum(data);
    case "Subarray with Maximum Sum":
      return maxSubarraySum(data);
    case "Spiralize Matrix":
      return spiralizeMatrix(data);
    case "Array Jumping Game":
      return arrayJumpingGame(data) ? 1 : 0;
    case "Array Jumping Game II":
      return arrayJumpingGame2(data);
    case "Merge Overlapping Intervals":
      return mergeIntervals(data);
    case "Minimum Path Sum in a Triangle":
      return minPathTriangle(data);
    case "Unique Paths in a Grid I":
      return uniquePathsI(data);
    case "Unique Paths in a Grid II":
      return uniquePathsII(data);
    case "Sanitize Parentheses in Expression":
      return sanitizeParens(data);
    case "Generate IP Addresses":
      return generateIps(data);
    case "Algorithmic Stock Trader I":
      return stockTrader(data, 1);
    case "Algorithmic Stock Trader II":
      return stockTrader(data, Infinity);
    case "Algorithmic Stock Trader III":
      return stockTrader(data, 2);
    case "Algorithmic Stock Trader IV":
      return stockTraderK(data);
    case "Compression I: RLE Compression":
      return rleCompress(data);
    case "Compression II: LZ Decompression":
      return lzDecode(data);
    case "Compression III: LZ Compression":
      return lzEncode(data);
    case "HammingCodes: Integer to Encoded Binary":
      return hammingEncode(data);
    case "HammingCodes: Encoded Binary to Integer":
      return hammingDecode(data);
    case "Encryption I: Caesar Cipher":
      return caesarCipher(data);
    case "Encryption II: Vigenère Cipher":
    case "Encryption II: Vigenere Cipher":
      return vigenereCipher(data);
    case "Shortest Path in a Grid":
      return shortestPathGrid(data);
    case "Proper 2-Coloring of a Graph":
      return twoColorGraph(data);
    case "Total Primes in a Range":
      return totalPrimesInRange(data);
    case "Square Root":
      return bigIntSqrtNearest(data);
    case "Find All Valid Math Expressions":
      return findAllExpressions(data);
    case "Total Ways to Sum II":
      return totalWaysToSumII(data);
    case "Largest Rectangle in a Matrix":
      return largestZeroRectangle(data);
    default:
      return null;
  }
}

function largestPrimeFactor(n) {
  let x = Number(n);
  let f = 2;
  let last = 1;
  while (f * f <= x) {
    if (x % f === 0) {
      last = f;
      x = Math.floor(x / f);
    } else f += f === 2 ? 1 : 2;
  }
  return Math.max(last, x);
}

function totalWaysToSum(n) {
  // partition count excluding n itself (Bitburner spec)
  const N = Number(n);
  const dp = Array(N + 1).fill(0);
  dp[0] = 1;
  for (let i = 1; i <= N - 1; i++) {
    for (let j = i; j <= N; j++) dp[j] += dp[j - i];
  }
  return dp[N];
}

function maxSubarraySum(arr) {
  let best = -Infinity;
  let cur = 0;
  for (const x of arr) {
    cur = Math.max(x, cur + x);
    best = Math.max(best, cur);
  }
  return best;
}

function spiralizeMatrix(mat) {
  const res = [];
  let top = 0,
    left = 0;
  let bottom = mat.length - 1;
  let right = mat[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let j = left; j <= right; j++) res.push(mat[top][j]);
    top++;
    for (let i = top; i <= bottom; i++) res.push(mat[i][right]);
    right--;
    if (top <= bottom) {
      for (let j = right; j >= left; j--) res.push(mat[bottom][j]);
      bottom--;
    }
    if (left <= right) {
      for (let i = bottom; i >= top; i--) res.push(mat[i][left]);
      left++;
    }
  }
  return res;
}

function arrayJumpingGame(arr) {
  let reach = 0;
  for (let i = 0; i < arr.length; i++) {
    if (i > reach) return false;
    reach = Math.max(reach, i + arr[i]);
  }
  return true;
}

function arrayJumpingGame2(arr) {
  let jumps = 0;
  let curEnd = 0;
  let far = 0;
  for (let i = 0; i < arr.length - 1; i++) {
    far = Math.max(far, i + arr[i]);
    if (i === curEnd) {
      jumps++;
      curEnd = far;
      if (curEnd >= arr.length - 1) break;
    }
  }
  return curEnd >= arr.length - 1 ? jumps : 0;
}

function mergeIntervals(intervals) {
  const arr = intervals
    .map((x) => [x[0], x[1]])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const res = [];
  for (const [s, e] of arr) {
    if (!res.length || s > res[res.length - 1][1]) res.push([s, e]);
    else res[res.length - 1][1] = Math.max(res[res.length - 1][1], e);
  }
  return res;
}

function minPathTriangle(tri) {
  const dp = tri[tri.length - 1].slice();
  for (let i = tri.length - 2; i >= 0; i--) {
    for (let j = 0; j <= i; j++) dp[j] = tri[i][j] + Math.min(dp[j], dp[j + 1]);
  }
  return dp[0];
}

function uniquePathsI(data) {
  const [m, n] = data;
  const dp = Array(n).fill(1);
  for (let i = 1; i < m; i++) for (let j = 1; j < n; j++) dp[j] += dp[j - 1];
  return dp[n - 1];
}

function uniquePathsII(grid) {
  const m = grid.length;
  const n = grid[0].length;
  const dp = Array(n).fill(0);
  dp[0] = grid[0][0] === 1 ? 0 : 1;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (grid[i][j] === 1) dp[j] = 0;
      else if (j > 0) dp[j] += dp[j - 1];
    }
  }
  return dp[n - 1];
}

function sanitizeParens(s) {
  const str = String(s);
  const res = new Set();
  const visited = new Set([str]);
  let q = [str];
  let found = false;

  const isValid = (x) => {
    let bal = 0;
    for (const ch of x) {
      if (ch === "(") bal++;
      else if (ch === ")") {
        bal--;
        if (bal < 0) return false;
      }
    }
    return bal === 0;
  };

  while (q.length && !found) {
    const next = [];
    for (const cur of q) {
      if (isValid(cur)) {
        res.add(cur);
        found = true;
      }
      if (found) continue;
      for (let i = 0; i < cur.length; i++) {
        const ch = cur[i];
        if (ch !== "(" && ch !== ")") continue;
        const cand = cur.slice(0, i) + cur.slice(i + 1);
        if (!visited.has(cand)) {
          visited.add(cand);
          next.push(cand);
        }
      }
    }
    q = next;
  }
  return [...res];
}

function generateIps(s) {
  const str = String(s);
  const res = [];
  for (let a = 1; a <= 3; a++) {
    for (let b = 1; b <= 3; b++) {
      for (let c = 1; c <= 3; c++) {
        const d = str.length - (a + b + c);
        if (d < 1 || d > 3) continue;
        const p1 = str.slice(0, a);
        const p2 = str.slice(a, a + b);
        const p3 = str.slice(a + b, a + b + c);
        const p4 = str.slice(a + b + c);
        const parts = [p1, p2, p3, p4];
        if (parts.some((p) => (p.length > 1 && p.startsWith("0")) || Number(p) > 255)) continue;
        res.push(parts.join("."));
      }
    }
  }
  return res;
}

function stockTrader(prices, k) {
  const arr = prices.map(Number);
  if (arr.length === 0) return 0;
  if (k === Infinity) {
    let prof = 0;
    for (let i = 1; i < arr.length; i++) if (arr[i] > arr[i - 1]) prof += arr[i] - arr[i - 1];
    return prof;
  }
  const buy = Array(k + 1).fill(-Infinity);
  const sell = Array(k + 1).fill(0);
  for (const p of arr) {
    for (let t = 1; t <= k; t++) {
      buy[t] = Math.max(buy[t], sell[t - 1] - p);
      sell[t] = Math.max(sell[t], buy[t] + p);
    }
  }
  return sell[k];
}

function stockTraderK(data) {
  const [k, prices] = data;
  const K = Number(k);
  if (!Number.isFinite(K) || K <= 0) return 0;
  return stockTrader(prices, K);
}

function rleCompress(plain) {
  const s = String(plain);
  if (s.length === 0) return "";
  let out = "";
  let count = 1;
  for (let i = 1; i < s.length; i++) {
    if (count < 9 && s[i] === s[i - 1]) {
      count++;
      continue;
    }
    out += String(count) + s[i - 1];
    count = 1;
  }
  out += String(count) + s[s.length - 1];
  return out;
}

// --- LZ compression variant used by Bitburner contracts (ported from reference implementation)
function lzDecode(compr) {
  const s = String(compr);
  let plain = "";
  for (let i = 0; i < s.length; ) {
    const literalLen = s.charCodeAt(i) - 0x30;
    if (literalLen < 0 || literalLen > 9 || i + 1 + literalLen > s.length) return "";
    plain += s.substring(i + 1, i + 1 + literalLen);
    i += 1 + literalLen;
    if (i >= s.length) break;
    const backLen = s.charCodeAt(i) - 0x30;
    if (backLen < 0 || backLen > 9) return "";
    if (backLen === 0) {
      i += 1;
      continue;
    }
    if (i + 1 >= s.length) return "";
    const backOff = s.charCodeAt(i + 1) - 0x30;
    if (backOff < 1 || backOff > 9 || backOff > plain.length) return "";
    for (let j = 0; j < backLen; j++) plain += plain[plain.length - backOff];
    i += 2;
  }
  return plain;
}

function lzEncode(plain) {
  const s = String(plain);
  // DP state like the game’s implementation: state[offset][len] -> best prefix string
  let cur = Array.from({ length: 10 }, () => Array(10).fill(null));
  let nxt = Array.from({ length: 10 }, () => Array(10).fill(null));

  const set = (state, i, j, str) => {
    const curStr = state[i][j];
    if (curStr == null || str.length < curStr.length) state[i][j] = str;
  };

  if (s.length === 0) return "";
  cur[0][1] = "";

  for (let i = 1; i < s.length; i++) {
    for (const row of nxt) row.fill(null);
    const c = s[i];

    // literals
    for (let len = 1; len <= 9; len++) {
      const str = cur[0][len];
      if (str == null) continue;

      if (len < 9) set(nxt, 0, len + 1, str);
      else set(nxt, 0, 1, str + "9" + s.substring(i - 9, i) + "0");

      for (let off = 1; off <= Math.min(9, i); off++) {
        if (s[i - off] === c) set(nxt, off, 1, str + String(len) + s.substring(i - len, i));
      }
    }

    // backrefs
    for (let off = 1; off <= 9; off++) {
      for (let len = 1; len <= 9; len++) {
        const str = cur[off][len];
        if (str == null) continue;

        if (s[i - off] === c) {
          if (len < 9) set(nxt, off, len + 1, str);
          else set(nxt, off, 1, str + "9" + String(off) + "0");
        }

        // start literal
        set(nxt, 0, 1, str + String(len) + String(off));

        // end backref and start new backref
        for (let newOff = 1; newOff <= Math.min(9, i); newOff++) {
          if (s[i - newOff] === c) set(nxt, newOff, 1, str + String(len) + String(off) + "0");
        }
      }
    }

    const tmp = nxt;
    nxt = cur;
    cur = tmp;
  }

  let best = null;
  for (let len = 1; len <= 9; len++) {
    let str = cur[0][len];
    if (str == null) continue;
    str += String(len) + s.substring(s.length - len);
    if (best == null || str.length < best.length) best = str;
  }
  for (let off = 1; off <= 9; off++) {
    for (let len = 1; len <= 9; len++) {
      let str = cur[off][len];
      if (str == null) continue;
      str += String(len) + String(off);
      if (best == null || str.length < best.length) best = str;
    }
  }
  return best ?? "";
}

// --- Hamming code (extended) ported from reference implementation
function hammingEncode(n) {
  const data = Number(n);
  const enc = [0];
  const bits = data
    .toString(2)
    .split("")
    .reverse()
    .map((v) => parseInt(v, 10));
  let k = bits.length;
  for (let i = 1; k > 0; i++) {
    if ((i & (i - 1)) !== 0) enc[i] = bits[--k];
    else enc[i] = 0;
  }
  let parityNumber = 0;
  for (let i = 0; i < enc.length; i++) if (enc[i]) parityNumber ^= i;
  const parityArr = parityNumber
    .toString(2)
    .split("")
    .reverse()
    .map((v) => parseInt(v, 10));
  for (let i = 0; i < parityArr.length; i++) enc[2 ** i] = parityArr[i] ? 1 : 0;
  let ones = 0;
  for (let i = 0; i < enc.length; i++) if (enc[i]) ones++;
  enc[0] = ones % 2 === 0 ? 0 : 1;
  return enc.join("");
}

function hammingDecode(s) {
  const str = String(s);
  let err = 0;
  const bits = [];
  for (let i = 0; i < str.length; i++) {
    const b = parseInt(str[i], 10);
    bits[i] = b;
    if (b) err ^= i;
  }
  if (err) bits[err] = bits[err] ? 0 : 1;
  let ans = "";
  for (let i = 1; i < bits.length; i++) {
    if ((i & (i - 1)) !== 0) ans += bits[i];
  }
  return parseInt(ans, 2);
}

function caesarCipher(data) {
  const [txt, shift] = data;
  const s = String(txt);
  const sh = Number(shift) % 26;
  return [...s]
    .map((ch) => (ch === " " ? " " : String.fromCharCode(((ch.charCodeAt(0) - 65 - sh + 26) % 26) + 65)))
    .join("");
}

function vigenereCipher(data) {
  const [txt, key] = data;
  const s = String(txt);
  const k = String(key);
  return [...s]
    .map((ch, i) =>
      ch === " "
        ? " "
        : String.fromCharCode(((ch.charCodeAt(0) - 2 * 65 + k.charCodeAt(i % k.length)) % 26) + 65),
    )
    .join("");
}

function shortestPathGrid(grid) {
  const g = grid;
  const h = g.length;
  const w = g[0].length;
  const dstY = h - 1;
  const dstX = w - 1;
  const dist = Array.from({ length: h }, () => Array(w).fill(Infinity));
  const prev = Array.from({ length: h }, () => Array(w).fill(null));
  const q = [];

  const ok = (y, x) => y >= 0 && y < h && x >= 0 && x < w && g[y][x] === 0;
  if (!ok(0, 0) || !ok(dstY, dstX)) return "";
  dist[0][0] = 0;
  q.push([0, 0]);

  const dirs = [
    [-1, 0, "U"],
    [1, 0, "D"],
    [0, -1, "L"],
    [0, 1, "R"],
  ];

  while (q.length) {
    const [y, x] = q.shift();
    if (y === dstY && x === dstX) break;
    for (const [dy, dx, ch] of dirs) {
      const ny = y + dy;
      const nx = x + dx;
      if (!ok(ny, nx)) continue;
      if (dist[ny][nx] !== Infinity) continue;
      dist[ny][nx] = dist[y][x] + 1;
      prev[ny][nx] = [y, x, ch];
      q.push([ny, nx]);
    }
  }

  if (!Number.isFinite(dist[dstY][dstX])) return "";
  let cy = dstY,
    cx = dstX;
  let out = "";
  while (cy !== 0 || cx !== 0) {
    const p = prev[cy][cx];
    if (!p) return "";
    const [py, px, ch] = p;
    out = ch + out;
    cy = py;
    cx = px;
  }
  return out;
}

function twoColorGraph(data) {
  const [n, edges] = data;
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const color = Array(n).fill(undefined);
  for (let i = 0; i < n; i++) {
    if (color[i] !== undefined) continue;
    color[i] = 0;
    const q = [i];
    while (q.length) {
      const v = q.pop();
      for (const u of adj[v]) {
        if (color[u] === undefined) {
          color[u] = color[v] === 0 ? 1 : 0;
          q.push(u);
        } else if (color[u] === color[v]) {
          return [];
        }
      }
    }
  }
  return color;
}

function totalPrimesInRange(data) {
  let [low, high] = data.map(Number);
  if (low < 2) low = 2;
  if (high < low) return 0;

  const limit = Math.floor(Math.sqrt(high));
  const sieve = Array(limit + 1).fill(false);
  const primes = [];
  for (let i = 2; i <= limit; i++) {
    if (sieve[i]) continue;
    primes.push(i);
    for (let j = i * i; j <= limit; j += i) sieve[j] = true;
  }

  const arr = Array(high - low + 1).fill(false);
  for (const p of primes) {
    const start = Math.max(p * p, Math.ceil(low / p) * p);
    for (let x = start; x <= high; x += p) arr[x - low] = true;
  }

  let count = 0;
  for (let i = 0; i < arr.length; i++) if (!arr[i]) count++;
  return count;
}

function bigIntSqrtNearest(data) {
  const x = typeof data === "bigint" ? data : BigInt(String(data));
  if (x < 0n) return "0";
  // integer sqrt floor via binary search
  let lo = 0n;
  let hi = 1n;
  while (hi * hi <= x) hi <<= 1n;
  while (lo + 1n < hi) {
    const mid = (lo + hi) >> 1n;
    const sq = mid * mid;
    if (sq <= x) lo = mid;
    else hi = mid;
  }
  const a = lo;
  const b = lo + 1n;
  const da = x - a * a;
  const db = b * b - x;
  return (db < da ? b : a).toString();
}

function findAllExpressions(data) {
  const num = String(data[0]);
  const target = Number(data[1]);
  const res = [];
  const helper = (path, pos, evaluated, multed) => {
    if (pos === num.length) {
      if (evaluated === target) res.push(path);
      return;
    }
    for (let i = pos; i < num.length; i++) {
      if (i !== pos && num[pos] === "0") break;
      const curStr = num.substring(pos, i + 1);
      const cur = parseInt(curStr, 10);
      if (pos === 0) helper(curStr, i + 1, cur, cur);
      else {
        helper(path + "+" + curStr, i + 1, evaluated + cur, cur);
        helper(path + "-" + curStr, i + 1, evaluated - cur, -cur);
        helper(path + "*" + curStr, i + 1, evaluated - multed + multed * cur, multed * cur);
      }
    }
  };
  helper("", 0, 0, 0);
  return res;
}

function totalWaysToSumII(data) {
  const n = Number(data[0]);
  const s = data[1].map(Number);
  const ways = Array(n + 1).fill(0);
  ways[0] = 1;
  for (const coin of s) {
    for (let j = coin; j <= n; j++) ways[j] += ways[j - coin];
  }
  return ways[n];
}

function largestZeroRectangle(data) {
  const grid = data;
  const rows = grid.length;
  const cols = grid[0].length;
  const hist = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let c = 0; c < cols; c++) {
    let run = 0;
    for (let r = 0; r < rows; r++) {
      if (grid[r][c] === 0) run++;
      else run = 0;
      hist[r][c] = run;
    }
  }
  let bestArea = 0;
  let best = [[0, 0],[0, 0]];
  for (let r = 0; r < rows; r++) {
    const row = hist[r];
    for (let c = 0; c < cols; c++) {
      if (row[c] === 0) continue;
      let left = c, right = c;
      while (row[left - 1] >= row[c]) left--;
      while (row[right + 1] >= row[c]) right++;
      const area = (right - left + 1) * row[c];
      if (area > bestArea) {
        bestArea = area;
        best = [[r - row[c] + 1, left],[r, right]];
      }
    }
  }
  return best;
}

