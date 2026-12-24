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
const get=async(u)=>{const C=await caches.open('om').catch(()=>null);const hit=C&&await C.match(u);if(hit)return hit.json();const r=await fetch(u);if(r.ok&&C)await C.put(u,r.clone()).catch(()=>{});const j=await r.json();if(!r.ok)throw new Error(r.status+' '+(j.reason||''));return j};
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
const ST={gor:[45.9844,7.7858,3129],jun:[46.5475,7.9853,3571],pil:[46.9790,8.2523,2105],mls:[46.5462,7.0178,1974],zer:[46.0292,7.7528,1638],abo:[46.4917,7.5608,1321],plf:[46.7478,7.2661,1042],int:[46.6722,7.8703,578],ber:[46.9908,7.4639,553],luz:[47.0364,8.3011,454]};
const SPANS=[['2026-01-01','2026-01-21'],['2026-01-22','2026-02-12'],['2026-11-12','2026-12-02'],['2026-12-03','2026-12-23']];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tryGet=async u=>{for(let k=0;k<7;k++){try{return await get(u)}catch(e){prog.textContent+=' .'+String(e.message).slice(0,40);if(k===6||/^400/.test(e.message))throw e;await sleep(/429/.test(e.message)?9000*(k+1):1500*(k+1))}}};
const iso=t=>{const [d,h]=t.split(' ');const [D,M,Y]=d.split('.');return `${Y}-${M}-${D}T${h}`};
async function truth(){const o={};await pool(Object.keys(ST),4,async s=>{const {h,rows}=await csv(`${SMN}${s}/ogd-smn_${s}_h_recent.csv`);const a=h.indexOf('sre000h0'),b=h.indexOf('ure200h0');const m=new Map();for(const r of rows){const t=iso(r[1]);m.set(t,{sun:r[a]===''?null:+r[a],rh:r[b]===''?null:+r[b]})}o[s]=m});return o}
const NOM={1000:110,950:540,925:760,900:990,850:1460,800:1950,700:3010,600:4200,500:5570};
const near=(s,lv)=>{const h=ST[s][2],a=lv.filter(l=>NOM[l]<=h).sort((x,y)=>NOM[y]-NOM[x]).slice(0,2),b=lv.filter(l=>NOM[l]>h).sort((x,y)=>NOM[x]-NOM[y]).slice(0,2);return [...a,...b]};
const prog=document.createElement('div');document.body.prepend(prog);
async function pull(base,model,vars0,names=Object.keys(ST)){let done=0;const o={};for(const s of names)o[s]=new Map();
  const vars=typeof vars0==='function'?[...new Set(names.flatMap(vars0))]:vars0;
  const c=k=>names.map(s=>ST[s][k]).join(',');let fail='';
  for(const span of SPANS){try{const j=await tryGet(`${base}?latitude=${c(0)}&longitude=${c(1)}&elevation=${c(2)}&start_date=${span[0]}&end_date=${span[1]}&timezone=UTC&models=${model}&hourly=${vars.join(',')}`);
    j.forEach((q,n)=>{const s=names[n];q.hourly.time.forEach((t,i)=>{const x={};for(const v of vars)x[v]=q.hourly[v]?q.hourly[v][i]:null;o[s].set(t,x)})});prog.textContent=model+' '+(++done)+'/'+SPANS.length}catch(e){fail+=' '+e.message}}
  if(fail)say('  pull',model,fail);return o}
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
    const lvs={icon_seamless:LV,ecmwf_ifs025:[1000,925,850,700,600,500],gfs_seamless:LV,best_match:LV};
    for(const m in lvs){store[m]=await pull(HF,m,s=>[...near(s,lvs[m]).flatMap(l=>['cloud_cover_'+l+'hPa','geopotential_height_'+l+'hPa']),'cloud_cover','cloud_cover_low','sunshine_duration','relative_humidity_2m'])}
    store.ch=await pull(HF,'meteoswiss_icon_seamless',['cloud_cover','cloud_cover_low','cloud_base','sunshine_duration','relative_humidity_2m']);
    const preds=[];
    for(const m in lvs){preds.push([m+' fixed',(s,t)=>{const x=store[m][s].get(t);return x&&x['cloud_cover_'+FIX[s]+'hPa']}],[m+' true',(s,t)=>{const x=store[m][s].get(t);return x&&at(x,ST[s][2],lvs[m])}],[m+' max150',(s,t)=>{const x=store[m][s].get(t);if(!x)return null;const h=ST[s][2];return Math.max(at(x,h,lvs[m]),at(x,h-150,lvs[m]),at(x,h+150,lvs[m]))}],[m+' rh2m',(s,t)=>store[m][s].get(t)?.relative_humidity_2m],[m+' low',(s,t)=>store[m][s].get(t)?.cloud_cover_low],[m+' total',(s,t)=>store[m][s].get(t)?.cloud_cover])}
    preds.push(['ch rh2m',(s,t)=>store.ch[s].get(t)?.relative_humidity_2m],['ch low',(s,t)=>store.ch[s].get(t)?.cloud_cover_low],['ch total',(s,t)=>store.ch[s].get(t)?.cloud_cover]);
    const mean=(ms,f)=>(s,t)=>{const v=ms.map(m=>f(m,s,t)).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
    const tr=(m,s,t)=>{const x=store[m][s].get(t);return x&&at(x,ST[s][2],lvs[m])};
    preds.push(['mean icon+ec+gfs true',mean(['icon_seamless','ecmwf_ifs025','gfs_seamless'],tr)],['mean icon+ec true',mean(['icon_seamless','ecmwf_ifs025'],tr)]);
    const hi=['gor','jun','pil','mls','zer','abo','plf'];
    say('AUC in-cloud (rh>=95,sun<5):',hi.join(' '),'| all');
    for(const [n,f] of preds){const P=[],Y=[];const row=hi.map(s=>{const p=[],y=[];for(const [t,v] of T[s])if(HOURS.includes(+t.slice(11,13))&&v.rh!=null&&v.sun!=null&&store.ch[s].has(t)){const q=f(s,t);if(q==null)continue;p.push(q);y.push(v.rh>=95&&v.sun<5?1:0)}P.push(...p);Y.push(...y);return f2(auc(p,y))});say(n.padEnd(30),row.join(' '),'|',f2(auc(P,Y)),P.length)}
    say('corr hourly sun:');
    const sunny={};for(const s in ST){sunny[s]=HOURS.filter(h=>Math.max(...[...T[s]].filter(([t])=>+t.slice(11,13)===h&&store.ch[s].has(t)).map(x=>x[1].sun??0))>=50)}
    say(JSON.stringify(sunny));
    for(const [n,f] of [...Object.keys(lvs).map(m=>[m+' sunshine',(s,t)=>store[m][s].get(t)?.sunshine_duration]),['ch sunshine',(s,t)=>store.ch[s].get(t)?.sunshine_duration],...preds.filter(x=>/total/.test(x[0]))]){const row=Object.keys(ST).map(s=>{const p=[],y=[];for(const [t,v] of T[s])if(sunny[s].includes(+t.slice(11,13))&&v.sun!=null){const q=f(s,t);if(q==null)continue;p.push(q);y.push(v.sun)}return f2(cor(p,y))});say(n.padEnd(24),row.join(' '))}
  },
});

Object.assign(jobs,{
  async bt2(){T=T||await truth();
    const names=['gor','jun','pil','mls','zer','abo','int','ber','luz'];
    const L=[1,2,3,5];const P={};
    for(const m of ['icon_seamless','ecmwf_ifs025','gfs_seamless','meteofrance_seamless','best_match'])P[m]=await pull(PR,m,L.map(l=>'sunshine_duration_previous_day'+l),names);
    P.ch=await pull(PR,'meteoswiss_icon_seamless',[1,2,3].map(l=>'cloud_cover_previous_day'+l),names);
    const days=[];for(const [a,b] of SPANS)for(let d=new Date(a+'T12:00Z');d<=new Date(b+'T12:00Z');d=new Date(+d+864e5))days.push(d.toISOString().slice(0,10));
    // most sun an hour of the day ever had at a station = what the ridges allow
    const top={};for(const s of names){top[s]={};for(const h of HOURS)top[s][h]=Math.max(...days.map(d=>T[s].get(`${d}T${String(h).padStart(2,'0')}:00`)?.sun??0))}
    const obs=(s,d)=>{let a=0,b=0;for(const h of HOURS){const v=T[s].get(`${d}T${String(h).padStart(2,'0')}:00`)?.sun;if(v==null)return null;if(top[s][h]<20)continue;a+=v;b+=top[s][h]}return a/b};
    const fc=(m,s,d,l)=>{let a=0,b=0;for(const h of HOURS){if(top[s][h]<20)continue;const x=P[m][s].get(`${d}T${String(h).padStart(2,'0')}:00`);if(!x)return null;let v;if(m==='ch'){const c=x['cloud_cover_previous_day'+l];if(c==null)return null;v=60*(1-c/100)}else{v=x['sunshine_duration_previous_day'+l];if(v==null)return null;v/=60}a+=Math.min(v,top[s][h]);b+=top[s][h]}return a/b};
    const all=[...Object.keys(P),'mean3','mean4','mean+ch'];
    const F=(m,s,d,l)=>{const set={mean3:['icon_seamless','ecmwf_ifs025','gfs_seamless'],mean4:['icon_seamless','ecmwf_ifs025','gfs_seamless','meteofrance_seamless'],'mean+ch':['icon_seamless','ecmwf_ifs025','gfs_seamless','meteofrance_seamless','ch']}[m];if(!set)return fc(m,s,d,l);const v=set.map(q=>fc(q,s,d,l)).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
    say('daily sun share: corr / MAE / hit% open(>=.5) per lead',L.join(','));
    for(const grp of [['gor','jun','zer'],['pil','mls','abo'],['int','ber','luz'],names]){say('--',grp.join(' '),'open days %',f2(grp.flatMap(s=>days.map(d=>obs(s,d))).filter(x=>x!=null).filter(x=>x>=.5).length/grp.flatMap(s=>days.map(d=>obs(s,d))).filter(x=>x!=null).length));
      for(const m of all){const row=L.map(l=>{const x=[],y=[];for(const s of grp)for(const d of days){const o=obs(s,d),f=F(m,s,d,l);if(o==null||f==null)continue;x.push(f);y.push(o)}if(!x.length)return '--';const hit=x.filter((v,i)=>(v>=.5)===(y[i]>=.5)).length/x.length;const mae=x.reduce((a,v,i)=>a+Math.abs(v-y[i]),0)/x.length;return `${f2(cor(x,y))}/${f2(mae)}/${(hit*100).toFixed(0)}(${x.length})`});say(m.padEnd(22),row.join('  '))}}
    // reliability of the mean at 2 days: forecast bin -> how often the day was open
    say('reliability mean4 lead 2,3 (mountains):');for(const l of [2,3]){const bins=[[0,.2],[.2,.4],[.4,.6],[.6,.8],[.8,1.01]];say('lead',l,bins.map(([a,b])=>{const y=[];for(const s of ['gor','jun','pil','mls','zer','abo'])for(const d of days){const f=F('mean4',s,d,l),o=obs(s,d);if(f!=null&&o!=null&&f>=a&&f<b)y.push(o)}return `${a}-${b}: n${y.length} mean${f2(y.reduce((p,q)=>p+q,0)/y.length)} open${f2(y.filter(o=>o>=.5).length/y.length)}`}).join(' | '))}
  },
});

const lvsOf={icon_seamless:LV,ecmwf_ifs025:[1000,925,850,700,600,500],gfs_seamless:LV};
const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x));
const avg=a=>{const v=a.filter(x=>x!=null&&!Number.isNaN(x));return v.length?v.reduce((p,q)=>p+q,0)/v.length:null};
const TOPS={gor:4400,jun:4100,pil:3200,mls:3000,zer:4400,abo:3000,plf:2100};
const UPF={gor:[600],jun:[500],pil:[700],mls:[700],zer:[700,600],abo:[800,700],plf:[850,800]};
async function loadHF(){for(const m in lvsOf)store[m]??=await pull(HF,m,s=>[...near(s,lvsOf[m]).flatMap(l=>['cloud_cover_'+l+'hPa','geopotential_height_'+l+'hPa']),'cloud_cover','cloud_cover_low','sunshine_duration','relative_humidity_2m']);
  store.ch??=await pull(HF,'meteoswiss_icon_seamless',['cloud_cover','cloud_cover_low','cloud_base','sunshine_duration','relative_humidity_2m'])}
Object.assign(jobs,{
  async bt3(){T=T||await truth();await loadHF();
    const hi=['gor','jun','pil','mls','zer','abo'];const H=[9,10,11,12,13,14];
    const lev=(m,s,t,h)=>{const x=store[m][s].get(t);return x?at(x,h,lvsOf[m]):null};
    const M3=['icon_seamless','ecmwf_ifs025','gfs_seamless'];
    const band=(ms,s,t)=>{const h=ST[s][2],top=TOPS[s];const hs=[];for(let z=h+250;z<=top;z+=400)hs.push(z);return avg(ms.map(m=>avg(hs.map(z=>lev(m,s,t,z)))))};
    const rhc=(m,s,t)=>{const r=store[m][s].get(t)?.relative_humidity_2m;return r==null?null:clamp((r-75)*4)};
    const sun=(m,s,t)=>{const v=store[m][s].get(t)?.sunshine_duration;return v==null?null:v/36};
    const top={};for(const s of hi){top[s]={};for(const h of H)top[s][h]=Math.max(...[...T[s]].filter(([t])=>+t.slice(11,13)===h&&store.ch[s].has(t)).map(x=>x[1].sun??0))}
    const C={
      'old: icon fixed':(s,t)=>{const x=store.icon_seamless[s].get(t);if(!x)return null;const shut=Math.max(x['cloud_cover_'+FIX[s]+'hPa'],avg(UPF[s].map(l=>x['cloud_cover_'+l+'hPa'])));return 100-.65*shut-.25*(100-sun('icon_seamless',s,t))},
      'icon true alt':(s,t)=>100-.65*Math.max(lev('icon_seamless',s,t,ST[s][2]),band(['icon_seamless'],s,t))-.25*(100-sun('icon_seamless',s,t)),
      'mean3 true alt':(s,t)=>100-.65*Math.max(avg(M3.map(m=>lev(m,s,t,ST[s][2]))),band(M3,s,t))-.25*(100-avg(['icon_seamless','ecmwf_ifs025'].map(m=>sun(m,s,t)))),
      'mean3 + ch sun':(s,t)=>100-.65*Math.max(avg(M3.map(m=>lev(m,s,t,ST[s][2]))),band(M3,s,t))-.25*(100-sun('ch',s,t)),
      'mean3+rh + ch sun':(s,t)=>100-.65*Math.max(avg([avg(M3.map(m=>lev(m,s,t,ST[s][2]))),rhc('ch',s,t)]),band(M3,s,t))-.25*(100-sun('ch',s,t)),
      'same, sun .45':(s,t)=>100-.5*Math.max(avg([avg(M3.map(m=>lev(m,s,t,ST[s][2]))),rhc('ch',s,t)]),band(M3,s,t))-.45*(100-sun('ch',s,t)),
      'same, sun mix .45':(s,t)=>100-.5*Math.max(avg([avg(M3.map(m=>lev(m,s,t,ST[s][2]))),rhc('ch',s,t)]),band(M3,s,t))-.45*(100-(.6*sun('ch',s,t)+.25*sun('icon_seamless',s,t)+.15*sun('ecmwf_ifs025',s,t))),
      'ch sun only':(s,t)=>sun('ch',s,t),'sun mix only':(s,t)=>.6*sun('ch',s,t)+.25*sun('icon_seamless',s,t)+.15*sun('ecmwf_ifs025',s,t),
      'sun .6':(s,t)=>100-.35*Math.max(avg([avg(M3.map(m=>lev(m,s,t,ST[s][2]))),rhc('ch',s,t)]),band(M3,s,t))-.6*(100-sun('ch',s,t)),
    };
    const days=[...new Set([...store.ch.gor.keys()].map(t=>t.slice(0,10)))];
    say('day score 9-14 UTC vs measured sun share: corr per station | all corr, AUC(open>=.5), hit at best cut, hit with 65/40 words');say(hi.join(' '));
    for(const n in C){const A=[],B=[];const row=hi.map(s=>{const p=[],y=[];for(const d of days){let a=[],o=0,b=0,ok=true;for(const h of H){if(top[s][h]<20)continue;const t=`${d}T${String(h).padStart(2,'0')}:00`;const v=T[s].get(t)?.sun;const q=C[n](s,t);if(v==null||q==null||Number.isNaN(q)){ok=false;break}a.push(q);o+=v;b+=top[s][h]}if(!ok||!a.length)continue;p.push(avg(a));y.push(o/b)}A.push(...p);B.push(...y);return f2(cor(p,y))});
      const Y=B.map(v=>v>=.5?1:0);let best=[0,0];for(let c=10;c<95;c+=2){const k=A.filter((v,i)=>(v>=c?1:0)===Y[i]).length/A.length;if(k>best[0])best=[k,c]}
      const go=A.map((v,i)=>[v,B[i]]).filter(x=>x[0]>=65),wait=A.map((v,i)=>[v,B[i]]).filter(x=>x[0]>=40&&x[0]<65),stop=A.map((v,i)=>[v,B[i]]).filter(x=>x[0]<40);
      const g=l=>`n${l.length} sun${f2(avg(l.map(x=>x[1])))} open${f2(l.filter(x=>x[1]>=.5).length/l.length)}`;
      say(n.padEnd(20),row.join(' '),'|',f2(cor(A,B)),f2(auc(A,Y)),(best[0]*100).toFixed(0)+'%@'+best[1],'| go',g(go),'| wait',g(wait),'| stop',g(stop))}
    // in-cloud probability from the blend
    say('in-cloud calibration of blend at our height (mean3 & ch rh):');const bins=[0,10,20,30,40,50,60,70,80,90,101];const cnt=bins.map(()=>[0,0]);
    for(const s of [...hi,'plf'])for(const [t,v] of T[s])if(H.includes(+t.slice(11,13))&&store.ch[s].has(t)&&v.rh!=null&&v.sun!=null){const c=avg([avg(M3.map(m=>lev(m,s,t,ST[s][2]))),rhc('ch',s,t)]);if(c==null)continue;const k=bins.findIndex((b,i)=>c>=b&&c<bins[i+1]);cnt[k][0]++;cnt[k][1]+=v.rh>=93&&v.sun<5?1:0}
    say(cnt.slice(0,-1).map((c,i)=>`${bins[i]}-${bins[i+1]}: ${c[0]}h ${(100*c[1]/c[0]).toFixed(0)}%`).join(' | '));
    const show=(n,f)=>{const P=[],Y=[];const row=[...hi,'plf'].map(s=>{const p=[],y=[];for(const [t,v] of T[s])if(H.includes(+t.slice(11,13))&&store.ch[s].has(t)&&v.rh!=null&&v.sun!=null){const q=f(s,t);if(q==null)continue;p.push(q);y.push(v.rh>=93&&v.sun<5?1:0)}P.push(...p);Y.push(...y);return f2(auc(p,y))});say(n.padEnd(20),row.join(' '),'|',f2(auc(P,Y)))};
    show('blend .5/.5',(s,t)=>avg([avg(M3.map(m=>lev(m,s,t,ST[s][2]))),rhc('ch',s,t)]));show('blend .3/.7',(s,t)=>.3*avg(M3.map(m=>lev(m,s,t,ST[s][2])))+.7*rhc('ch',s,t));show('+icon rh',(s,t)=>avg([avg(M3.map(m=>lev(m,s,t,ST[s][2]))),rhc('ch',s,t),rhc('icon_seamless',s,t)]));show('levels only',(s,t)=>avg(M3.map(m=>lev(m,s,t,ST[s][2]))));show('ch rh only',(s,t)=>rhc('ch',s,t))
  },
  async bt4(){T=T||await truth();const names=['gor','jun','pil','mls','zer','abo','plf'];const L=[1,2,3,5];const P={};
    P.ch=await pull(PR,'meteoswiss_icon_seamless',[1,2,3].flatMap(l=>['relative_humidity_2m_previous_day'+l,'cloud_cover_previous_day'+l]),names);
    for(const m of ['icon_seamless','ecmwf_ifs025'])P[m]=await pull(PR,m,L.map(l=>'relative_humidity_2m_previous_day'+l),names);
    const H=[9,10,11,12,13,14];say('in-cloud AUC by lead from 2m humidity',names.join(' '));
    for(const m of ['ch','icon_seamless','ecmwf_ifs025','ch+icon','ch+icon+ec'])for(const l of L){const set=m.split('+').map(x=>({ch:'ch',icon:'icon_seamless',ec:'ecmwf_ifs025'})[x]??x);const A=[],Y=[];const row=names.map(s=>{const p=[],y=[];for(const [t,v] of T[s])if(H.includes(+t.slice(11,13))&&P.ch[s].has(t)&&v.rh!=null&&v.sun!=null){const q=avg(set.map(k=>P[k][s].get(t)?.['relative_humidity_2m_previous_day'+l]));if(q==null)continue;p.push(q);y.push(v.rh>=93&&v.sun<5?1:0)}A.push(...p);Y.push(...y);return p.length?f2(auc(p,y)):'--'});say(m.padEnd(16),'lead',l,row.join(' '),'|',A.length?f2(auc(A,Y)):'--')}
  },
});

// ridge regression, features already roughly 0..1
const solve=(A,b)=>{const n=b.length,M=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(M[k][i])>Math.abs(M[p][i]))p=k;[M[i],M[p]]=[M[p],M[i]];for(let k=0;k<n;k++)if(k!==i){const f=M[k][i]/M[i][i];for(let c=i;c<=n;c++)M[k][c]-=f*M[i][c]}}return M.map((r,i)=>r[n]/r[i])};
const fit=(X,y,lam=2)=>{const n=X[0].length+1;const A=Array.from({length:n},()=>Array(n).fill(0)),b=Array(n).fill(0);X.forEach((x,i)=>{const r=[1,...x];for(let a=0;a<n;a++){b[a]+=r[a]*y[i];for(let c=0;c<n;c++)A[a][c]+=r[a]*r[c]}});for(let a=1;a<n;a++)A[a][a]+=lam;return solve(A,b)};
const pred=(w,x)=>w[0]+x.reduce((a,v,i)=>a+v*w[i+1],0);
Object.assign(jobs,{
  async bt5(){T=T||await truth();const names=['gor','jun','pil','mls','zer','abo','int','ber','luz'];const L=[1,2,3,5];const P={};
    P.ch=await pull(PR,'meteoswiss_icon_seamless',[1,2,3].flatMap(l=>['relative_humidity_2m_previous_day'+l,'cloud_cover_previous_day'+l]),names);
    for(const m of ['icon_seamless','ecmwf_ifs025','gfs_seamless'])P[m]=await pull(PR,m,L.flatMap(l=>['cloud_cover_previous_day'+l,'sunshine_duration_previous_day'+l,'relative_humidity_2m_previous_day'+l]),names);
    const H=[9,10,11,12,13,14];
    const top={};for(const s of names){top[s]={};for(const h of H)top[s][h]=Math.max(...[...T[s]].filter(([t])=>+t.slice(11,13)===h&&P.ch[s].has(t)).map(x=>x[1].sun??0))}
    const days=[...new Set([...P.ch.gor.keys()].map(t=>t.slice(0,10)))];
    const feat=(k,s,d,l)=>{const [m,v]=k.split('.');const a=[];for(const h of H){if(top[s][h]<20)continue;const x=P[{ch:'ch',de:'icon_seamless',eu:'ecmwf_ifs025',us:'gfs_seamless'}[m]][s].get(`${d}T${String(h).padStart(2,'0')}:00`);if(!x)return null;const q=v==='c'?x['cloud_cover_previous_day'+l]:v==='s'?x['sunshine_duration_previous_day'+l]:x['relative_humidity_2m_previous_day'+l];if(q==null)return null;a.push(v==='c'?1-q/100:v==='s'?q/3600:clamp((100-q)/30,0,1))}return a.length?avg(a):null};
    const obs=(s,d)=>{let a=0,b=0;for(const h of H){if(top[s][h]<20)continue;const v=T[s].get(`${d}T${String(h).padStart(2,'0')}:00`)?.sun;if(v==null)return null;a+=v;b+=top[s][h]}return b?a/b:null};
    const fold=d=>d<'2026-01-22'?0:d<'2026-02-13'?1:d<'2026-12-03'?2:3;
    const sets={'now(de sun raw)':null,'ch.c':['ch.c'],'de.s':['de.s'],'de.c':['de.c'],'de.c,s':['de.c','de.s'],'eu.c,s':['eu.c','eu.s'],'us.c,s':['us.c','us.s'],'ch.c,h':['ch.c','ch.h'],'ch+de':['ch.c','de.c','de.s'],'ch.h+de':['ch.c','ch.h','de.c','de.s'],'ch.h+de+eu':['ch.c','ch.h','de.c','de.s','eu.c','eu.s'],'all':['ch.c','ch.h','de.c','de.s','eu.c','eu.s','us.c'],'de.h+eu.h':['de.c','de.s','de.h','eu.c','eu.s','eu.h']};
    say('cross-validated daily sun share, corr/MAE/hit; leads',L.join(','));
    for(const n in sets){const row=L.map(l=>{const rows=[];for(const s of names)for(const d of days){const y=obs(s,d);const x=(sets[n]??['de.s']).map(k=>feat(k,s,d,l));if(y==null||x.some(v=>v==null))continue;rows.push({x,y,f:fold(d)})}if(rows.length<100)return '--';const p=[],y=[];if(!sets[n])rows.forEach(r=>{p.push(r.x[0]);y.push(r.y)});else for(let f=0;f<4;f++){const tr=rows.filter(r=>r.f!==f),te=rows.filter(r=>r.f===f);const w=fit(tr.map(r=>r.x),tr.map(r=>r.y));te.forEach(r=>{p.push(clamp(pred(w,r.x),0,1));y.push(r.y)})}
      const hit=p.filter((v,i)=>(v>=.5)===(y[i]>=.5)).length/p.length;return `${f2(cor(p,y))}/${f2(p.reduce((a,v,i)=>a+Math.abs(v-y[i]),0)/p.length)}/${(100*hit).toFixed(0)}`});say(n.padEnd(18),row.join('   '))}
    for(const n of ['ch.h+de','ch.h+de+eu','de.c,s','de.h+eu.h'])for(const l of L){const X=[],Y=[];for(const s of names)for(const d of days){const y=obs(s,d);const x=sets[n].map(k=>feat(k,s,d,l));if(y==null||x.some(v=>v==null))continue;X.push(x);Y.push(y)}if(X.length>100)say('w',n,'lead',l,'n',X.length,fit(X,Y).map(f2).join(' '))}
    // how often right, by what the calibrated number says (cv, lead 2)
    for(const l of [1,2,3]){const rows=[];for(const s of names.slice(0,6))for(const d of days){const y=obs(s,d);const x=sets['ch.h+de+eu'].map(k=>feat(k,s,d,l));if(y==null||x.some(v=>v==null))continue;rows.push({x,y,f:fold(d)})}const p=[],y=[];for(let f=0;f<4;f++){const tr=rows.filter(r=>r.f!==f);const w=fit(tr.map(r=>r.x),tr.map(r=>r.y));rows.filter(r=>r.f===f).forEach(r=>{p.push(clamp(pred(w,r.x),0,1));y.push(r.y)})}say('mountains lead',l,[[0,.2],[.2,.4],[.4,.6],[.6,.8],[.8,1.01]].map(([a,b])=>{const q=y.filter((v,i)=>p[i]>=a&&p[i]<b);return `${a}-${b}: n${q.length} mean${f2(avg(q))} open${f2(q.filter(v=>v>=.5).length/q.length)}`}).join(' | '))}
  },
});

Object.assign(jobs,{
  async bt6(){T=T||await truth();await loadHF();const hi=['gor','jun','pil','mls','zer','abo'],lo=['int','ber','luz','plf'];const names=[...hi,...lo];const H=[9,10,11,12,13,14];const M3=['icon_seamless','ecmwf_ifs025','gfs_seamless'];
    const lev=(m,s,t,h)=>{const x=store[m][s].get(t);return x?at(x,h,lvsOf[m]):null};
    const band=(ms,s,t)=>{const h=ST[s][2],tp=TOPS[s]??2500;const hs=[];for(let z=h+250;z<=tp;z+=400)hs.push(z);return avg(ms.map(m=>avg(hs.map(z=>lev(m,s,t,z)))))};
    const top={};for(const s of names){top[s]={};for(const h of H)top[s][h]=Math.max(...[...T[s]].filter(([t])=>+t.slice(11,13)===h&&store.ch[s].has(t)).map(x=>x[1].sun??0))}
    const days=[...new Set([...store.ch.gor.keys()].map(t=>t.slice(0,10)))];const K={ch:'ch',de:'icon_seamless',eu:'ecmwf_ifs025',us:'gfs_seamless'};
    const one=(k,s,t)=>{if(k==='lev')return 1-avg(M3.map(m=>lev(m,s,t,ST[s][2])))/100;if(k==='lev2')return 1-avg(['icon_seamless','ecmwf_ifs025'].map(m=>lev(m,s,t,ST[s][2])))/100;if(k==='band')return 1-band(M3,s,t)/100;if(k==='band2')return 1-band(['icon_seamless','ecmwf_ifs025'],s,t)/100;if(k==='fix')return 1-store.icon_seamless[s].get(t)['cloud_cover_'+FIX[s]+'hPa']/100;const [m,v]=k.split('.');const x=store[K[m]][s].get(t);if(!x)return null;return v==='c'?1-x.cloud_cover/100:v==='s'?x.sunshine_duration/3600:v==='l'?1-x.cloud_cover_low/100:clamp((100-x.relative_humidity_2m)/30,0,1)};
    const fold=d=>d<'2026-01-22'?0:d<'2026-02-13'?1:d<'2026-12-03'?2:3;
    const data=(keys,ns)=>{const rows=[];for(const s of ns)for(const d of days){let y=0,b=0,ok=true;const x=keys.map(()=>[]);for(const h of H){if(top[s][h]<20)continue;const t=`${d}T${String(h).padStart(2,'0')}:00`;const v=T[s].get(t)?.sun;if(v==null){ok=false;break}y+=v;b+=top[s][h];keys.forEach((k,i)=>{const q=one(k,s,t);if(q==null||Number.isNaN(q))ok=false;x[i].push(q)})}if(ok&&b)rows.push({x:x.map(avg),y:y/b,f:fold(d)})}return rows};
    const cv=(rows)=>{const p=[],y=[];for(let f=0;f<4;f++){const tr=rows.filter(r=>r.f!==f);const w=fit(tr.map(r=>r.x),tr.map(r=>r.y));rows.filter(r=>r.f===f).forEach(r=>{p.push(clamp(pred(w,r.x),0,1));y.push(r.y)})}const hit=p.filter((v,i)=>(v>=.5)===(y[i]>=.5)).length/p.length;return `${f2(cor(p,y))}/${f2(p.reduce((a,v,i)=>a+Math.abs(v-y[i]),0)/p.length)}/${(100*hit).toFixed(0)}`};
    const B=['ch.c','ch.s','ch.h','de.c','de.s','eu.c','eu.s'];
    const sets={'de.s only':['de.s'],'fix+de.s (old)':['fix','de.s'],'lev+de.s':['lev','de.s'],'ch.s':['ch.s'],'ch.s,h':['ch.s','ch.h'],base:B,'base+eu.h':[...B,'eu.h'],'base+lev':[...B,'lev'],'base+lev+band':[...B,'lev','band'],'base+lev2+band2':[...B,'lev2','band2'],'base+band':[...B,'band'],'small: ch.s,h de.s eu.s lev band':['ch.s','ch.h','de.s','eu.s','lev','band'],'no ch: de eu lev band':['de.c','de.s','de.h','eu.c','eu.s','eu.h','lev','band'],'no ch no lev':['de.c','de.s','de.h','eu.c','eu.s','eu.h']};
    say('HF cv corr/MAE/hit: mountains | low');for(const n in sets)say(n.padEnd(34),cv(data(sets[n],hi)),' | ',cv(data(sets[n],lo)));
    for(const n of ['base+lev+band','small: ch.s,h de.s eu.s lev band','no ch: de eu lev band']){const r=data(sets[n],hi);say('w',n,sets[n].join(' '),fit(r.map(q=>q.x),r.map(q=>q.y)).map(f2).join(' '))}
    // in-cloud hourly logistic by bins is in bt3
  },
});

Object.assign(jobs,{
  async bt7(){T=T||await truth();const names=['gor','jun','pil','mls','zer','abo','int','ber','luz'];const L=[1,2,3,5];const P={};
    P.ch=await pull(PR,'meteoswiss_icon_seamless',[1,2,3].flatMap(l=>['relative_humidity_2m_previous_day'+l,'cloud_cover_previous_day'+l]),names);
    for(const m of ['icon_seamless','ecmwf_ifs025','gfs_seamless'])P[m]=await pull(PR,m,L.flatMap(l=>['cloud_cover_previous_day'+l,'sunshine_duration_previous_day'+l,'relative_humidity_2m_previous_day'+l]),names);
    const H=[9,10,11,12,13,14];const K={ch:'ch',de:'icon_seamless',eu:'ecmwf_ifs025',us:'gfs_seamless'};
    const top={};for(const s of names){top[s]={};for(const h of H)top[s][h]=Math.max(...[...T[s]].filter(([t])=>+t.slice(11,13)===h&&P.ch[s].has(t)).map(x=>x[1].sun??0))}
    const days=[...new Set([...P.ch.gor.keys()].map(t=>t.slice(0,10)))];const fold=d=>d<'2026-01-22'?0:d<'2026-02-13'?1:d<'2026-12-03'?2:3;
    const rowsOf=(keys,ls,ns=names)=>{const rows=[];for(const l of ls)for(const s of ns)for(const d of days){let y=0,b=0,ok=true;const x=keys.map(()=>[]);for(const h of H){if(top[s][h]<20)continue;const t=`${d}T${String(h).padStart(2,'0')}:00`;const v=T[s].get(t)?.sun;if(v==null){ok=false;break}y+=v;b+=top[s][h];keys.forEach((k,i)=>{const [m,q]=k.split('.');const r=P[K[m]][s].get(t);const z=r&&(q==='c'?r['cloud_cover_previous_day'+l]:q==='s'?r['sunshine_duration_previous_day'+l]:r['relative_humidity_2m_previous_day'+l]);if(z==null)ok=false;x[i].push(q==='c'?1-z/100:q==='s'?z/3600:clamp((100-z)/30,0,1))})}if(ok&&b)rows.push({x:x.map(avg),y:y/b,f:fold(d),s})}return rows};
    const cv=rows=>{const p=[],y=[];for(let f=0;f<4;f++){const tr=rows.filter(r=>r.f!==f);const w=fit(tr.map(r=>r.x),tr.map(r=>r.y));rows.filter(r=>r.f===f).forEach(r=>{p.push(clamp(pred(w,r.x),0,1));y.push(r.y)})}const hit=p.filter((v,i)=>(v>=.5)===(y[i]>=.5)).length/p.length;return `${f2(cor(p,y))}/${f2(p.reduce((a,v,i)=>a+Math.abs(v-y[i]),0)/p.length)}/${(100*hit).toFixed(0)}`};
    const sets={ch:['ch.c','ch.h'],de:['de.c','de.s','de.h'],eu:['eu.c','eu.s','eu.h'],us:['us.c','us.s','us.h'],'ch+de+eu':['ch.c','ch.h','de.c','de.s','eu.c','eu.s','eu.h'],'ch+eu':['ch.c','ch.h','eu.c','eu.s','eu.h'],'de+eu':['de.c','de.s','de.h','eu.c','eu.s','eu.h'],'eu+us':['eu.c','eu.s','eu.h','us.c','us.s','us.h'],'de+eu+us':['de.c','de.s','de.h','eu.c','eu.s','eu.h','us.c','us.s','us.h']};
    for(const n in sets)for(const ls of [[1,2],[3],[5]]){const r=rowsOf(sets[n],ls);if(r.length<200)continue;say(n.padEnd(9),'lead',ls.join('+'),cv(r),'w',fit(r.map(q=>q.x),r.map(q=>q.y)).map(f2).join(' '))}
    // reliability at lead 5 without the Swiss model
    for(const [n,ls] of [['ch+de+eu',[1,2]],['ch+de+eu',[3]],['de+eu',[5]]]){const rows=rowsOf(sets[n],ls,names.slice(0,6));const p=[],y=[];for(let f=0;f<4;f++){const tr=rows.filter(r=>r.f!==f);const w=fit(tr.map(r=>r.x),tr.map(r=>r.y));rows.filter(r=>r.f===f).forEach(r=>{p.push(clamp(pred(w,r.x),0,1));y.push(r.y)})}say('mountains',n,ls.join('+'),[[0,.2],[.2,.4],[.4,.65],[.65,.8],[.8,1.01]].map(([a,b])=>{const q=y.filter((v,i)=>p[i]>=a&&p[i]<b);return `${a}-${b}: n${q.length} mean${f2(avg(q))} open${f2(q.filter(v=>v>=.5).length/q.length)}`}).join(' | '))}
  },
});
(async()=>{const q=location.hash.slice(1).split(',');try{for(const j of q)await jobs[j]();say('DONE')}catch(e){say('FAIL',String(e&&e.stack||e))}})();
