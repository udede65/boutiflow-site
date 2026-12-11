const allowedSources=new Set(['instagram','youtube','tiktok','google','bing','direct','social','organic']);
const allowedCampaigns=new Set(['booking','calendar','balance','launch-2026-11']);
export function sourceContext(url,referrer=''){
 const u=new URL(url);let source=u.searchParams.get('utm_source');
 if(!allowedSources.has(source)){
  let host='';try{host=new URL(referrer).hostname;}catch{}
  source=/^(www\.)?google\.(com|de|fr|es|ru|co\.uk|com\.tr|com\.my)$/.test(host)?'google':/(^|\.)bing\.com$/.test(host)?'bing':/(^|\.)instagram\.com$/.test(host)?'instagram':/(^|\.)youtube\.com$/.test(host)?'youtube':host?'other':'direct';
 }
 const c=u.searchParams.get('utm_campaign');return {source,campaign:allowedCampaigns.has(c)?c:'none'};
}
export function calculateStay(arrival,departure,total,received){
 const date=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:NaN;};
 const a=date(arrival),b=date(departure);if(total===''||received==='')return null;
 const t=Number(total),r=Number(received);
 if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||!Number.isFinite(t)||!Number.isFinite(r)||t<0||r<0||r>t||t>1e12)return null;
 return {nights:Math.round((b-a)/86400000),balance:Math.round((t-r)*100)/100};
}
