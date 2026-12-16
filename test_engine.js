import test from 'node:test';import assert from 'node:assert/strict';import {START,END,WARM,SYMBOLS,days,simulate,ema,merge,parseCSV,closedDay,shift} from './engine.js';
const until=[END,closedDay()].sort()[0],flat=(last=START)=>Object.fromEntries(SYMBOLS.map(s=>[s,days(WARM,last).map(day=>({day,o:100,h:101,l:99,c:100,v:100}))])),fake=cs=>Object.fromEntries(cs.map(c=>[c.day,{signal:true,reason:'fixture'}]));
test('EMA',()=>assert.deepEqual(ema([1,2,3,4],3),[null,null,2,3]));
test('HOLD',()=>{const r=simulate(flat(),START);assert.equal(r.daily.at(-1).equity,1000);assert.equal(r.closed,0);});
test('missing',()=>{const d=flat();d['BTC/EUR'].shift();assert.throws(()=>simulate(d,START),/Nedostaju/);});
test('stop first and risk incl costs',()=>{const d=flat();for(const s of SYMBOLS)Object.assign(d[s].at(-1),{h:110,l:90});const r=simulate(d,START,fake);assert.equal(r.closed,2);assert.ok(Math.abs(r.daily.at(-1).equity-980)<1e-8);assert.ok(r.trades.filter(x=>x.action==='SELL').every(x=>x.reason==='STOP'));});
test('target',()=>{const d=flat();for(const s of SYMBOLS)Object.assign(d[s].at(-1),{h:110,c:105});const r=simulate(d,START,fake);assert.equal(r.closed,2);assert.ok(r.daily.at(-1).equity>1000);});
test('gap and final close',()=>{const next=shift(START,1);if(until<next)return;const d=flat(next);for(const s of SYMBOLS)Object.assign(d[s].at(-1),{o:80,h:81,l:79,c:80});const r=simulate(d,next,fake);assert.ok(r.daily.at(-1).equity<980);assert.equal(r.closed,2);});
test('reject conflicting data',()=>{const d=flat();assert.throws(()=>merge(d,{'BTC/EUR':[{...d['BTC/EUR'][0],c:100.5}]}),/Sukob/);});
test('CSV validation',()=>{assert.equal(parseCSV('date,open,high,low,close,volume\n2026-09-06,100,101,99,100,100','test').length,1);assert.throws(()=>parseCSV('2026-09-06,100,90,80,100,1','test'));});
test('30-day final exit and gap with fixed test clock',t=>{t.mock.timers.enable({apis:['Date'],now:new Date('2027-01-15T00:00:00Z')});const d=flat(END),r=simulate(d,END,fake);assert.equal(r.closed,2);assert.equal(r.positions.length,0);assert.equal(r.daily.length,30);const next=shift(START,1),g=flat(next);for(const s of SYMBOLS)Object.assign(g[s].at(-1),{o:80,h:81,l:79,c:80});const gr=simulate(g,next,fake);assert.ok(gr.daily.at(-1).equity<980);assert.equal(gr.closed,2);});
import {readFileSync} from 'node:fs';
import {simulateAll,STRATEGIES,strategyIndicators} from './engine.js';
test('all 5 independent strategies match Windows Python 2.0 reference',t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date('2027-01-15T00:00:00Z')});
 const cases=JSON.parse(readFileSync(new URL('./parity_fixture.json',import.meta.url),'utf8')),traded=new Set();
 function near(a,b,path=''){if(typeof b==='number'){assert.ok(typeof a==='number'&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b)),`${path}: ${a} != ${b}`);}else if(b&&typeof b==='object'){assert.deepEqual(Object.keys(a),Object.keys(b),path);for(const k of Object.keys(b))near(a[k],b[k],path+'.'+k);}else assert.equal(a,b,path);}
 for(const c of cases){const r=simulateAll(c.candles,END);assert.equal(r.length,5);for(let i=0;i<5;i++){assert.equal(r[i].name,STRATEGIES[i]);const exp=c.expected[i];for(const k of Object.keys(exp))near(r[i][k],exp[k],i+'.'+k);if(r[i].trades.length)traded.add(i);assert.equal(r[i].positions.length,0);}}
 assert.equal(traded.size,5,'fixture must exercise all five strategies');
});
test('all strategies reject incomplete data',()=>{const d=flat();d['ETH/EUR'].pop();assert.throws(()=>simulateAll(d,START),/Nedostaju/);});
test('no future data leakage in any signal',()=>{const d=flat(shift(START,2))['BTC/EUR'];for(let i=0;i<5;i++){const a=strategyIndicators(d,i),b=strategyIndicators(d.slice(0,-1),i);for(const day of Object.keys(b))assert.deepEqual(a[day],b[day]);}});
