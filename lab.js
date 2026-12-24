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
(async()=>{const q=location.hash.slice(1).split(',');try{for(const j of q)await jobs[j]();say('DONE')}catch(e){say('FAIL',String(e&&e.stack||e))}})();
