const out=[];const say=(...a)=>{out.push(a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' '));document.getElementById('o').textContent=out.join('\n')};
const SMN='https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/';
const csv=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(r.status+' '+u);const t=new TextDecoder('latin1').decode(await r.arrayBuffer());const [h,...rows]=t.trim().split(/\r?\n/).map(l=>l.split(';'));return {h,rows}};
const dist=(a,b,c,d)=>{const r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.hypot(x,y)*6371};
const SPOTS={Bern:[46.949,7.439],Gruyeres:[46.584,7.082],Zermatt:[46.0207,7.7491],Gornergrat:[45.9832,7.7843],Oeschinensee:[46.4975,7.714],Interlaken:[46.6863,7.8632],Scheidegg:[46.5851,7.9609],Murren:[46.5598,7.8925],Luzern:[47.0502,8.3093],Rigi:[47.0568,8.4851],Basel:[47.55,7.59]};
const jobs={
  async stations(){const {h,rows}=await csv(SMN+'ogd-smn_meta_stations.csv');say(h.join('|'));const [A,La,Lo]=[h.findIndex(x=>/height_masl/.test(x)),h.findIndex(x=>/wgs84_lat/.test(x)),h.findIndex(x=>/wgs84_lon/.test(x))];
    for(const [n,[a,b]] of Object.entries(SPOTS)){const near=rows.map(r=>[r[0],r[1],+r[A],dist(a,b,+r[La],+r[Lo])]).sort((x,y)=>x[3]-y[3]).slice(0,7);say(n,near.map(x=>`${x[0]} ${x[1]} ${x[2]}m ${x[3].toFixed(1)}km`).join(' ; '))}
    const p=await csv(SMN+'ogd-smn_meta_parameters.csv');say(p.h.join('|'));for(const r of p.rows)if(/sonnen|sunshine|humid|global/i.test(r.join(' ')))say(r.slice(0,5).join('|').slice(0,200))},
  async now(){for(const s of ['gor','zer','int','jun','mls','luz','ber','abo','pil']){for(const k of ['t_now','h_now','h_recent']){try{const {h,rows}=await csv(`${SMN}${s}/ogd-smn_${s}_${k}.csv`);if(s==='gor')say(k,h.join('|'));const L=rows[rows.length-1];const pick=['sre000z0','ure200s0','tre200s0','sre000h0','ure200h0','fkl010z1','fu3010z1'].filter(x=>h.includes(x)).map(x=>x+'='+L[h.indexOf(x)]);say(s,k,rows.length,rows[0][1],L[1],pick.join(' '))}catch(e){say(s,k,'ERR',String(e))}}}},
};
const PR='https://previous-runs-api.open-meteo.com/v1/forecast',HF='https://historical-forecast-api.open-meteo.com/v1/forecast',FC='https://api.open-meteo.com/v1/forecast';
const get=async(u)=>{const r=await fetch(u);const j=await r.json();if(!r.ok)throw new Error(r.status+' '+(j.reason||''));return j};
const count=(a)=>a?a.filter(x=>x!=null).length+'/'+a.length:'none';
const pool=async(xs,n,f)=>{const out=[];let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<xs.length){const k=i++;try{out[k]=await f(xs[k])}catch(e){out[k]='ERR '+String(e.message).slice(0,90)}}}));return out};
Object.assign(jobs,{
  async probe(){
    const ll='latitude=45.9844&longitude=7.7858&elevation=3129&start_date=2026-12-10&end_date=2026-12-11&timezone=UTC';
    const xs=[];
    for(const m of ['icon_seamless','icon_d2','icon_eu','ecmwf_ifs025','ecmwf_ifs','gfs_seamless','meteofrance_seamless','ukmo_seamless','best_match']){
      for(const v of ['cloud_cover_previous_day2,relative_humidity_2m_previous_day2','cloud_cover_low_previous_day2,cloud_cover_mid_previous_day2,sunshine_duration_previous_day2','cloud_cover_700hPa_previous_day2','relative_humidity_700hPa_previous_day2','geopotential_height_700hPa_previous_day2'])xs.push(['PR',PR,m,v]);
      xs.push(['HF',HF,m,'cloud_cover_low,cloud_cover_mid,sunshine_duration,cloud_cover_1000hPa,cloud_cover_950hPa,cloud_cover_925hPa,cloud_cover_900hPa,cloud_cover_850hPa,cloud_cover_800hPa,cloud_cover_700hPa,cloud_cover_600hPa,geopotential_height_850hPa,geopotential_height_700hPa']);
    }
    const r=await pool(xs,6,async([n,b,m,v])=>{const j=await get(`${b}?${ll}&models=${m}&hourly=${v}`);return Object.keys(j.hourly).slice(1).map(k=>k+'='+count(j.hourly[k])).join(' ')});
    xs.forEach((x,i)=>say(x[0],x[2],r[i].startsWith('ERR')?x[3]+' '+r[i]:r[i]));
  },
  async probe2(){
    const ll='latitude=45.9844&longitude=7.7858&elevation=3129&start_date=2026-12-26&end_date=2027-01-01&timezone=UTC';
    const xs=[];
    for(const m of ['meteoswiss_icon_seamless','icon_seamless','icon_d2','icon_eu','ecmwf_ifs025','gfs_seamless','meteofrance_seamless','best_match'])xs.push([FC,m,'cloud_base,cloud_cover_1000hPa,cloud_cover_975hPa,cloud_cover_950hPa,cloud_cover_925hPa,cloud_cover_900hPa,cloud_cover_850hPa,cloud_cover_800hPa,cloud_cover_750hPa,cloud_cover_700hPa,cloud_cover_650hPa,cloud_cover_600hPa,cloud_cover_500hPa,geopotential_height_925hPa,geopotential_height_850hPa,geopotential_height_700hPa,visibility,freezing_level_height']);
    for(const m of ['meteoswiss_icon_ch2_ensemble','meteoswiss_icon_ch2','icon_d2','icon_eu','ecmwf_ifs025'])for(const v of ['cloud_cover','cloud_cover_low','cloud_cover_700hPa','sunshine_duration'])xs.push(['https://ensemble-api.open-meteo.com/v1/ensemble',m,v]);
    const r=await pool(xs,6,async([b,m,v])=>{const j=await get(`${b}?${ll}&models=${m}&hourly=${v}`);const k=Object.keys(j.hourly).slice(1);return v.includes(',')?k.map(x=>x+'='+count(j.hourly[x])).join(' '):v+' members '+k.length+' '+count(j.hourly[k[0]])});
    xs.forEach((x,i)=>say(x[1],r[i].startsWith('ERR')?x[2]+' '+r[i]:r[i]));
  },
});

// ---- back-test against MeteoSwiss stations ----
const ST={gor:[45.9844,7.7858,3129],jun:[46.5475,7.9853,3571],egh:[46.4265,8.0927,2892],pil:[46.9790,8.2523,2105],mls:[46.5462,7.0178,1974],zer:[46.0292,7.7528,1638],bla:[46.4208,7.8231,1548],abo:[46.4917,7.5608,1321],plf:[46.7478,7.2661,1042],fru:[46.5989,7.6575,756],int:[46.6722,7.8703,578],thu:[46.7497,7.5855,570],ber:[46.9908,7.4639,553],luz:[47.0364,8.3011,454]};
const SPANS=[['2026-01-01','2026-02-28'],['2026-11-10','2026-12-23']];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tryGet=async u=>{for(let k=0;k<7;k++){try{return await get(u)}catch(e){prog.textContent+=' .'+String(e.message).slice(0,40);if(k===6||/^400/.test(e.message))throw e;await sleep(/429/.test(e.message)?9000*(k+1):1500*(k+1))}}};
const iso=t=>{const [d,h]=t.split(' ');const [D,M,Y]=d.split('.');return `${Y}-${M}-${D}T${h}`};
async function truth(){const o={};await pool(Object.keys(ST),4,async s=>{const {h,rows}=await csv(`${SMN}${s}/ogd-smn_${s}_h_recent.csv`);const a=h.indexOf('sre000h0'),b=h.indexOf('ure200h0');const m=new Map();for(const r of rows){const t=iso(r[1]);m.set(t,{sun:r[a]===''?null:+r[a],rh:r[b]===''?null:+r[b]})}o[s]=m});return o}
const NOM={1000:110,950:540,925:760,900:990,850:1460,800:1950,700:3010,600:4200,500:5570};
const near=(s,lv)=>{const h=ST[s][2],a=lv.filter(l=>NOM[l]<=h).sort((x,y)=>NOM[y]-NOM[x]).slice(0,2),b=lv.filter(l=>NOM[l]>h).sort((x,y)=>NOM[x]-NOM[y]).slice(0,2);return [...a,...b]};
const prog=document.createElement('div');document.body.prepend(prog);
async function pull(base,model,vars0,names=Object.keys(ST)){let done=0;const o={};for(const s of names)o[s]=new Map();
  const jobsL=[];for(const span of SPANS)for(const s of names)jobsL.push([span,s]);
  const r=await pool(jobsL,3,async([span,s])=>{const vars=typeof vars0==='function'?vars0(s):vars0;const [la,lo,el]=ST[s];const j=await tryGet(`${base}?latitude=${la}&longitude=${lo}&elevation=${el}&start_date=${span[0]}&end_date=${span[1]}&timezone=UTC&models=${model}&hourly=${vars.join(',')}`);
    j.hourly.time.forEach((t,i)=>{const x={};for(const v of vars)x[v]=j.hourly[v]?j.hourly[v][i]:null;o[s].set(t,x)});prog.textContent=model+' '+(++done)+'/'+jobsL.length;return 'ok'});
  const bad=r.filter(x=>x!=='ok');if(bad.length)say('  pull',model,bad.length,'failed',bad[0]);return o}
const auc=(p,y)=>{const a=p.map((x,i)=>[x,y[i]]).filter(x=>x[0]!=null&&!Number.isNaN(x[0]));a.sort((q,w)=>q[0]-w[0]);let R=0,P=0,i=0;while(i<a.length){let k=i;while(k<a.length&&a[k][0]===a[i][0])k++;const rk=(i+1+k)/2;for(let m=i;m<k;m++)if(a[m][1]){R+=rk;P++}i=k}const N=a.length-P;return P&&N?(R-P*(P+1)/2)/(P*N):NaN};
const cor=(x,y)=>{const n=x.length,mx=x.reduce((a,b)=>a+b,0)/n,my=y.reduce((a,b)=>a+b,0)/n;let a=0,b=0,c=0;for(let i=0;i<n;i++){a+=(x[i]-mx)*(y[i]-my);b+=(x[i]-mx)**2;c+=(y[i]-my)**2}return a/Math.sqrt(b*c)};
const LV=[1000,950,925,900,850,800,700,600,500];
const FIX={gor:700,jun:600,egh:700,pil:800,mls:800,zer:800,bla:850,abo:850,plf:900,fru:900,int:900,thu:900,ber:900,luz:900};
const at=(x,h,lv)=>{const c=lv.map(l=>[x['geopotential_height_'+l+'hPa'],x['cloud_cover_'+l+'hPa']]).filter(q=>q[0]!=null&&q[1]!=null).sort((a,b)=>a[0]-b[0]);if(c.length<2)return null;if(h<=c[0][0])return c[0][1];for(let i=1;i<c.length;i++)if(h<=c[i][0]){const w=(h-c[i-1][0])/(c[i][0]-c[i-1][0]);return c[i-1][1]*(1-w)+c[i][1]*w}return c[c.length-1][1]};
const f2=x=>x==null||Number.isNaN(x)?'--':x.toFixed(2);
let T=null;
const HOURS=[8,9,10,11,12,13,14,15];
const store={};
Object.assign(jobs,{
  async bt1(){T=T||await truth();
    for(const s in ST){let n=0,c=0,su=0;for(const [t,v] of T[s])if(HOURS.includes(+t.slice(11,13))&&SPANS.some(q=>t.slice(0,10)>=q[0]&&t.slice(0,10)<=q[1])&&v.rh!=null&&v.sun!=null){n++;c+=v.rh>=95&&v.sun<5;su+=v.sun}say('obs',s,ST[s][2]+'m','hours',n,'incloud%',(100*c/n).toFixed(0),'sun min/h',(su/n).toFixed(0))}
    const lvs={icon_seamless:LV,ecmwf_ifs025:[1000,925,850,700,600,500],gfs_seamless:LV,ukmo_seamless:LV,best_match:LV};
    for(const m in lvs){store[m]=await pull(HF,m,s=>[...near(s,lvs[m]).flatMap(l=>['cloud_cover_'+l+'hPa','geopotential_height_'+l+'hPa']),'cloud_cover','cloud_cover_low','sunshine_duration','relative_humidity_2m'])}
    store.ch=await pull(HF,'meteoswiss_icon_seamless',['cloud_cover','cloud_cover_low','cloud_base','sunshine_duration','relative_humidity_2m']);
    const preds=[];
    for(const m in lvs){preds.push([m+' fixed',(s,t)=>{const x=store[m][s].get(t);return x&&x['cloud_cover_'+FIX[s]+'hPa']}],[m+' true',(s,t)=>{const x=store[m][s].get(t);return x&&at(x,ST[s][2],lvs[m])}],[m+' max150',(s,t)=>{const x=store[m][s].get(t);if(!x)return null;const h=ST[s][2];return Math.max(at(x,h,lvs[m]),at(x,h-150,lvs[m]),at(x,h+150,lvs[m]))}],[m+' rh2m',(s,t)=>store[m][s].get(t)?.relative_humidity_2m],[m+' low',(s,t)=>store[m][s].get(t)?.cloud_cover_low],[m+' total',(s,t)=>store[m][s].get(t)?.cloud_cover])}
    preds.push(['ch rh2m',(s,t)=>store.ch[s].get(t)?.relative_humidity_2m],['ch low',(s,t)=>store.ch[s].get(t)?.cloud_cover_low],['ch total',(s,t)=>store.ch[s].get(t)?.cloud_cover]);
    const mean=(ms,f)=>(s,t)=>{const v=ms.map(m=>f(m,s,t)).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
    const tr=(m,s,t)=>{const x=store[m][s].get(t);return x&&at(x,ST[s][2],lvs[m])};
    preds.push(['mean icon+ec+gfs true',mean(['icon_seamless','ecmwf_ifs025','gfs_seamless'],tr)],['mean icon+ec+gfs+ukmo true',mean(['icon_seamless','ecmwf_ifs025','gfs_seamless','ukmo_seamless'],tr)],['mean icon+ec true',mean(['icon_seamless','ecmwf_ifs025'],tr)]);
    const hi=['gor','jun','egh','pil','mls','zer','bla','abo','plf'];
    say('AUC in-cloud (rh>=95,sun<5):',hi.join(' '),'| all');
    for(const [n,f] of preds){const P=[],Y=[];const row=hi.map(s=>{const p=[],y=[];for(const [t,v] of T[s])if(HOURS.includes(+t.slice(11,13))&&v.rh!=null&&v.sun!=null&&store.ch[s].has(t)){const q=f(s,t);if(q==null)continue;p.push(q);y.push(v.rh>=95&&v.sun<5?1:0)}P.push(...p);Y.push(...y);return f2(auc(p,y))});say(n.padEnd(30),row.join(' '),'|',f2(auc(P,Y)),P.length)}
    say('corr hourly sun:');
    const sunny={};for(const s in ST){sunny[s]=HOURS.filter(h=>Math.max(...[...T[s]].filter(([t])=>+t.slice(11,13)===h&&store.ch[s].has(t)).map(x=>x[1].sun??0))>=50)}
    say(JSON.stringify(sunny));
    for(const [n,f] of [...Object.keys(lvs).map(m=>[m+' sunshine',(s,t)=>store[m][s].get(t)?.sunshine_duration]),['ch sunshine',(s,t)=>store.ch[s].get(t)?.sunshine_duration],...preds.filter(x=>/total/.test(x[0]))]){const row=Object.keys(ST).map(s=>{const p=[],y=[];for(const [t,v] of T[s])if(sunny[s].includes(+t.slice(11,13))&&v.sun!=null){const q=f(s,t);if(q==null)continue;p.push(q);y.push(v.sun)}return f2(cor(p,y))});say(n.padEnd(24),row.join(' '))}
  },
});
(async()=>{const q=location.hash.slice(1).split(',');try{for(const j of q)await jobs[j]();say('DONE')}catch(e){say('FAIL',String(e&&e.stack||e))}})();
