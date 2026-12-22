// Prueba de la actitud (frontend/js/actitud.js): estimador con una grabación real del F-35A y horizonte real del P-51D.
// Uso: node tests/test_actitud.mjs
// Carga base.js + actitud.js tal cual los usa el navegador y les pasa la grabación fila por fila.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({performance, console});
for (const f of ['frontend/js/base.js', 'frontend/js/actitud.js'])
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, {filename: f});

const csv = fs.readFileSync(path.join(root, 'muestras/alabeo_maniobras_2026-12-19.csv'), 'utf8')
  .split(/\r?\n/).filter(l => l && !l.startsWith('#'));
const head = csv.shift().split(',');
const rows = csv.map(l => Object.fromEntries(l.split(',').map((v, i) => [head[i], +v])));

let fails = 0;
const check = (ok, msg) => { console.log((ok ? 'OK   ' : 'FALLA') + '  ' + msg); if (!ok) fails++; };

const bank = [];
for (const r of rows) {
  const h = r.hdg * Math.PI / 180;
  // en la grabación mapa y estado se leyeron juntos, unas 10 veces por segundo
  ctx.attMap([{icon: 'Player', dx: Math.sin(h), dy: -Math.cos(h)}], r.t);
  ctx.attState({'Wx, deg/s': r.wx, 'Ny': r.ny, 'TAS, km/h': r.tas}, r.t);
  bank.push([r.t, vm.runInContext('ATT.bank', ctx)]);
}
const during = (a, b) => bank.filter(([t]) => t >= a && t <= b).map(([, v]) => v);

const level = during(1, 14);
check(Math.max(...level.map(Math.abs)) < 3, `vuelo recto (1–14 s): alabeo dentro de ±3° (máx ${Math.max(...level.map(Math.abs)).toFixed(1)}°)`);
const turn = during(15.5, 17.4);
check(turn.every(v => v > 70 && v < 100), `viraje de 7–10 G (15,5–17,4 s): alabeo entre 70° y 100° (${Math.min(...turn).toFixed(0)}°…${Math.max(...turn).toFixed(0)}°)`);
const roll = during(19.5, 20.2);
check(roll.some(v => Math.abs(v) > 120), `tonel (19,5–20,2 s): pasa por invertido, |alabeo| > 120° (máx ${Math.max(...roll.map(Math.abs)).toFixed(0)}°)`);

// ---- Horizonte real (P-51D, muestras/indicators_p-51d-20-na_2026-12-19.jsonl, ~10 lecturas/s) ----
// Se le da el horizonte solo en una de cada dos lecturas y el estado (Wx) en todas: en las lecturas sin horizonte,
// el alabeo integrado debe quedar cerca del real (−aviahorizon_roll).
{
  const P = fs.readFileSync(path.join(root, 'muestras/indicators_p-51d-20-na_2026-12-19.jsonl'), 'utf8')
    .split(/\r?\n/).filter(Boolean).map(l => JSON.parse(l)).filter(r => r.indicators && r.state && r.indicators.valid);
  vm.runInContext('ATT.t=null;ATT.real=false;ATT.moved=undefined;ATT.bank=0', ctx);
  const err = [];
  P.forEach((r, k) => {
    ctx.attState(r.state, r.t);
    if (k % 2 === 0) ctx.attInd(r.indicators, r.state);
    else {
      const truth = -r.indicators.aviahorizon_roll, est = vm.runInContext('ATT.bank', ctx);
      err.push(Math.abs(((est - truth + 540) % 360) - 180));
    }
  });
  err.sort((a, b) => a - b);
  const med = err[Math.floor(err.length / 2)], p95 = err[Math.floor(err.length * .95)];
  check(vm.runInContext('ATT.real', ctx) === true, 'P-51: se reconoce el horizonte real');
  check(med < 2, `P-51: entre lecturas, error mediano ${med.toFixed(1)}° (< 2°)`);
  check(p95 < 12, `P-51: entre lecturas, error p95 ${p95.toFixed(1)}° (< 12°)`);
}

console.log(fails ? `\n${fails} prueba(s) fallaron` : '\nTodo bien');
process.exit(fails ? 1 : 0);
