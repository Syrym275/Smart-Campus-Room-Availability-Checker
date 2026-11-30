import fs from "node:fs";
import rules from "./rules.js";
globalThis.JSObject1 = rules; // runAll() refers to JSObject1 like inside Appsmith
const cases = JSON.parse(fs.readFileSync(new URL("./cases.json", import.meta.url)));
let pass = 0;
for (const c of cases) { const r = rules.check(c.start, c.duration, c.blocked); const ok = r.code === c.code; if (ok) pass++; console.log(c.id, ok ? "PASS" : "FAIL", "| expected", c.code, "| observed", r.code, "|", r.message); }
const rows = rules.runAll();
console.log("runAll rows:", rows.length, "| PASS:", rows.filter((x) => x.result === "PASS").length, "| FAIL:", rows.filter((x) => x.result === "FAIL").length);
rows.filter((x) => ["T8", "T14"].includes(x.id)).forEach((x) => console.log(x.id, x.result, x.observed));
console.log("TOTAL (check) ", pass, "/", cases.length);
