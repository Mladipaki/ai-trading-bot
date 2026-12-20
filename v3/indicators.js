export const START='2026-12-15', END='2027-01-13', SYMBOLS=['BTC/EUR','ETH/EUR'], INITIAL=1000, FEE=.0025, SLIP=.001;
export const shift=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export const WARM=shift(START,-100), closedDay=()=>shift(new Date().toISOString().slice(0,10),-1);
export function days(a,b){const r=[];for(let d=a;d<=b;d=shift(d,1))r.push(d);return r;}
export function validate(x){if(!/^\d{4}-\d{2}-\d{2}$/.test(x.day)||shift(x.day,0)!==x.day||![x.o,x.h,x.l,x.c,x.v].every(Number.isFinite)||Math.min(x.o,x.h,x.l,x.c)<=0||x.v<0||x.l>Math.min(x.o,x.c)||x.h<Math.max(x.o,x.c))throw Error('Neispravna sveća: '+x.day);return x;}
export function ema(v,n){const o=Array(v.length).fill(null);if(v.length<n)return o;o[n-1]=v.slice(0,n).reduce((a,b)=>a+b,0)/n;const a=2/(n+1);for(let i=n;i<v.length;i++)o[i]=a*v[i]+(1-a)*o[i-1];return o;}
export function indicators(cs){const c=cs.map(x=>x.c),e20=ema(c,20),e50=ema(c,50),e12=ema(c,12),e26=ema(c,26),m=c.slice(25).map((_,i)=>e12[i+25]-e26[i+25]),sig=ema(m,9);let gain=0,loss=0;return Object.fromEntries(cs.map((x,i)=>{let rsi=null;if(i){const diff=c[i]-c[i-1],g=Math.max(diff,0),l=Math.max(-diff,0);if(i<=14){gain+=g/14;loss+=l/14;}else{gain=(gain*13+g)/14;loss=(loss*13+l)/14;}if(i>=14)rsi=loss?100-100/(1+gain/loss):gain?100:50;}const hist=i>=33?m[i-25]-sig[i-25]:null,avg=i>=20?cs.slice(i-20,i).reduce((a,z)=>a+z.v,0)/20:null,checks=[e50[i]!==null&&x.c>e20[i]&&e20[i]>e50[i],rsi!==null&&rsi>=50&&rsi<=70,hist!==null&&hist>0,avg!==null&&x.v>avg];return [x.day,{ema20:e20[i],ema50:e50[i],rsi,hist,vol_avg:avg,signal:checks.every(Boolean),reason:['trend','RSI','MACD','volumen'].map((k,j)=>k+(checks[j]?' OK':' NE')).join(', ')}];}));}
export const STRATEGIES = Object.freeze(['Original 1.0','EMA trend','RSI oporavak','MACD presek','Proboj 20 dana']);
export const RULES = Object.freeze(['Trend + RSI 50–70 + pozitivan MACD histogram + volumen iznad proseka prethodnih 20 dana','Zatvaranje > EMA20 > EMA50','RSI prelazi sa vrednosti ispod 30 na 30 ili više','MACD histogram prelazi sa nepozitivnog na pozitivan','Zatvaranje iznad maksimuma prethodnih 20 dana']);
export function strategyIndicators(cs,strategy=0){
  if(!Number.isInteger(strategy)||strategy<0||strategy>=STRATEGIES.length)throw Error('Nepoznata strategija.');
  const out=indicators(cs); if(!strategy)return out;
  for(let i=1;i<cs.length;i++){
    const bar=cs[i],cur=out[bar.day],old=out[cs[i-1].day];
    const checks=[cur.ema50!==null&&bar.c>cur.ema20&&cur.ema20>cur.ema50,
      old.rsi!==null&&cur.rsi!==null&&old.rsi<30&&cur.rsi>=30,
      old.hist!==null&&cur.hist!==null&&old.hist<=0&&cur.hist>0,
      i>=20&&bar.c>Math.max(...cs.slice(i-20,i).map(x=>x.h))];
    cur.signal=checks[strategy-1];cur.reason=STRATEGIES[strategy]+(cur.signal?' DA':' NE');
  }
  return out;
}
