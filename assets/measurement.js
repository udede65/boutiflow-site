import {sourceContext,calculateStay} from './growth-core.mjs';
const TOKEN='phc_BEFXL9EBFSW8M8hp2SDRKVoC3SVWzjMRC865xG7VCLFD';
const ENDPOINT='https://eu.i.posthog.com/i/v0/e/';
const CHOICE='bf_measurement_consent_v1';
const TEST=new URL(location.href).searchParams.get('qa')==='1'||location.hostname==='127.0.0.1'||location.hostname==='localhost';
const lang=document.documentElement.lang,topic=document.body.dataset.topic||'home';
// The Apple provider token is verified. Each explicit social link gets its own
// campaign token even if optional website measurement is declined.
const incoming=sourceContext(location.href);
const channel={instagram:'ig',youtube:'yt',tiktok:'tt'}[incoming.source];
if(channel&&['en','tr','de','fr','es','ru'].includes(lang)&&['home','booking','calendar','excel'].includes(topic)){
 document.querySelectorAll('a[href*="apps.apple.com"]').forEach(a=>{
  const url=new URL(a.href);if(url.hostname!=='apps.apple.com')return;
  url.searchParams.set('ct',`bf_${channel}_${lang}_${topic}`);a.href=url.href;
 });
}
const read=(s,k)=>{try{return s.getItem(k);}catch{return null;}};
const write=(s,k,v)=>{try{s.setItem(k,v);}catch{}};
let consent=read(localStorage,CHOICE)==='yes';
let sid=consent?read(sessionStorage,'bf_visit'):null;
let attribution=null;
try{attribution=JSON.parse(read(sessionStorage,'bf_source'));}catch{}
if(!attribution||!['source','campaign'].every(k=>typeof attribution[k]==='string'))attribution=sourceContext(location.href,document.referrer);
// Never read form fields or send arbitrary URL/query/referrer values.
function track(event,properties={}){
 if(!consent||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;
 if(!sid){sid='bf_web_'+crypto.randomUUID();write(sessionStorage,'bf_visit',sid);}
 write(sessionStorage,'bf_source',JSON.stringify(attribution));
 const payload={api_key:TOKEN,event,distinct_id:sid,properties:{...properties,language:lang,topic,path:location.pathname,source:attribution.source,campaign:attribution.campaign,platform:'website',is_test:TEST,$process_person_profile:false,$geoip_disable:true,$ip:'0.0.0.0'}};
 fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true,credentials:'omit'}).catch(()=>{});
}
const panel=document.querySelector('.measurement-panel');
if(panel&&!read(localStorage,CHOICE)&&navigator.globalPrivacyControl!==true&&navigator.doNotTrack!=='1')panel.hidden=false;
document.querySelectorAll('[data-measurement-open]').forEach(b=>b.addEventListener('click',()=>{panel.hidden=false;panel.querySelector('button').focus();}));
document.querySelectorAll('[data-consent]').forEach(b=>b.addEventListener('click',()=>{
 const previous=consent;consent=b.dataset.consent==='yes';write(localStorage,CHOICE,consent?'yes':'no');panel.hidden=true;
 if(!consent){sid=null;try{sessionStorage.removeItem('bf_visit');sessionStorage.removeItem('bf_source');}catch{}}
 else if(!previous)track('web_page_view');
}));
track('web_page_view');
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;
 if(a.hostname==='apps.apple.com')track('web_app_store_click',{placement:a.closest('header')?'header':a.closest('.article-cta,.final-cta')?'footer':a.closest('.hero')?'hero':'article'});
 if(a.dataset.action==='video-download')track('web_video_download_requested');
});
document.addEventListener('bf_download',e=>{const allowed=['requested','prepared','failed'];if(allowed.includes(e.detail?.state))track('web_excel_'+e.detail.state);});
document.querySelectorAll('video[data-video]').forEach(v=>{
 let started=false,completed=false;
 v.addEventListener('play',()=>{if(!started){track('web_video_started',{video:v.dataset.video});started=true;}});
 v.addEventListener('ended',()=>{if(!completed){track('web_video_completed',{video:v.dataset.video});completed=true;}});
});
document.querySelectorAll('[data-calculator]').forEach(form=>{
 const get=name=>form.querySelector(`[name="${name}"]`).value;
 const nights=form.querySelector('[data-nights]');
 const balance=form.querySelector('[data-balance]');
 const error=form.querySelector('[data-calc-error]');
 const demo=form.querySelector('[data-demo-dates]');
 const number=new Intl.NumberFormat(lang,{maximumFractionDigits:2});
 const date=new Intl.DateTimeFormat(lang,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 const update=()=>{
  const arrival=get('arrival'),departure=get('departure');
  const result=calculateStay(arrival,departure,get('total'),get('received'));
  error.textContent=result?'':form.dataset.invalid;
  nights.textContent=result?number.format(result.nights):'—';
  balance.textContent=result?number.format(result.balance):'—';
  if(!demo)return;
  demo.hidden=!result;
  if(!result)return;
  const first=new Date(arrival+'T00:00:00Z');
  const checkout=new Date(departure+'T00:00:00Z');
  const last=new Date(checkout);
  last.setUTCDate(last.getUTCDate()-1);
  demo.querySelector('[data-booked-range]').textContent=result.nights===1?date.format(first):date.formatRange(first,last);
  demo.querySelector('[data-checkout-date]').textContent=date.format(checkout);
 };
 form.addEventListener('input',update);update();
});
