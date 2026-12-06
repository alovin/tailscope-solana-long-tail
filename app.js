"use strict";
const $=s=>document.querySelector(s);
let tokens=[],live=false,preset="all",selectedId=null,scatterPoints=[];
let watchlist=new Set(JSON.parse(localStorage.getItem("tailscope_watch")||"[]"));
let wallets=JSON.parse(localStorage.getItem("tailscope_wallets")||"[]");

const fmt$=v=>v==null||isNaN(v)?"—":v>=1e9?"$"+(v/1e9).toFixed(2)+"B":v>=1e6?"$"+(v/1e6).toFixed(1)+"M":v>=1e3?"$"+(v/1e3).toFixed(1)+"K":"$"+v.toFixed(2);
const fmtPrice=v=>v==null?"—":v>=1?"$"+v.toLocaleString(undefined,{maximumFractionDigits:2}):v>=0.01?"$"+v.toFixed(4):"$"+v.toPrecision(3);
const pct=v=>v==null||isNaN(v)?"—":(v>=0?"+":"")+v.toFixed(1)+"%";
const cls=v=>v>=0?"pos":"neg";
function segment(t){const m=t.market_cap||0;return m>=5e9?"Core":m>=5e8?"Mid":m>=5e7?"Long tail":"Deep tail";}
const SEG_COLOR={"Core":"#14f195","Mid":"#4cc9f0","Long tail":"#ffb020","Deep tail":"#ff5470"};
function liq(t){return t.market_cap? (t.total_volume||0)/t.market_cap:0;}
function riskParts(t){
  const l=liq(t), thin=l>=0.20?0:l>=0.10?8:l>=0.05?16:l>=0.02?24:l>=0.01?32:40;
  const vol=Math.min(30,(Math.abs(t.price_change_percentage_24h_in_currency||0)+Math.abs(t.price_change_percentage_7d_in_currency||0)/3)*0.55);
  const dd=Math.min(20,Math.abs(Math.min(0,t.ath_change_percentage||0))*0.22);
  const tail=t.market_cap>=5e9?0:t.market_cap>=5e8?3:t.market_cap>=5e7?7:10;
  return{thin,vol:+vol.toFixed(1),dd:+dd.toFixed(1),tail,total:Math.round(thin+vol+dd+tail)};
}
function signal(t){const r=riskParts(t).total,l=liq(t),c=t.price_change_percentage_24h_in_currency||0;
  if(r>=70)return["⛔ Extreme risk","sig-bad"]; if(l<0.01)return["🕳 Exit may be thin","sig-bad"];
  if(c>15&&l>0.15)return["🔥 Hot & liquid","sig-warn"]; if(c>5&&r<45)return["↗ Momentum, manageable","sig-good"];
  if(Math.abs(c)<3&&l>0.05&&r<45)return["🌱 Quiet & liquid","sig-good"]; if(r>=55)return["⚠ Elevated risk","sig-warn"];
  return["• Neutral","sig-neutral"];}
function spark(t){ if(t.sparkline_in_7d&&t.sparkline_in_7d.price&&t.sparkline_in_7d.price.length>2)return t.sparkline_in_7d.price;
  // deterministic illustrative sparkline for sample mode
  let seed=0;for(const ch of t.id)seed=(seed*31+ch.charCodeAt(0))%9973;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
  const drift=(t.price_change_percentage_7d_in_currency||0)/100,pts=[];let v=1/(1+drift);
  for(let i=0;i<42;i++){v*=1+drift/42+(rnd()-0.5)*0.035;pts.push(v*t.current_price);}return pts;}

function enrich(list){return list.map(t=>({...t,_seg:segment(t),_liq:liq(t),_risk:riskParts(t).total}));}

function renderKPIs(){
  const total=tokens.reduce((a,t)=>a+(t.market_cap||0),0),vol=tokens.reduce((a,t)=>a+(t.total_volume||0),0);
  const tail=tokens.filter(t=>t._seg==="Long tail"||t._seg==="Deep tail");
  const danger=tokens.filter(t=>t._risk>=65),gainers=tokens.filter(t=>(t.price_change_percentage_24h_in_currency||0)>0).length;
  const med=[...tokens].sort((a,b)=>a._liq-b._liq)[Math.floor(tokens.length/2)];
  const cards=[["Tokens tracked",tokens.length,"Solana ecosystem"],["Combined market cap",fmt$(total),"24h volume "+fmt$(vol)],
  ["Long + deep tail",tail.length+" tokens",fmt$(tail.reduce((a,t)=>a+t.market_cap,0))+" combined"],
  ["Median Vol/MCap",(med?med._liq*100:0).toFixed(1)+"%","daily turnover of the middle token"],
  ["In danger zone (risk ≥65)",danger.length+" tokens",gainers+" of "+tokens.length+" green in 24h"]];
  $("#kpis").innerHTML=cards.map(c=>`<div class="kpi"><small>${c[0]}</small><b>${c[1]}</b><span>${c[2]}</span></div>`).join("");
}
function setupCanvas(cv,h){const dpr=window.devicePixelRatio||1,w=cv.clientWidth;cv.width=w*dpr;cv.height=h*dpr;cv.style.height=h+"px";const ctx=cv.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);return[ctx,w,h];}
function renderScatter(){
  const cv=$("#scatter"),[ctx,w,h]=setupCanvas(cv,320),pad={l:44,r:14,t:14,b:36};
  const xs=tokens.map(t=>t._risk),ys=tokens.map(t=>t.price_change_percentage_7d_in_currency||0);
  const yMax=Math.max(40,...ys.map(Math.abs))*1.1;
  const X=v=>pad.l+(v/100)*(w-pad.l-pad.r),Y=v=>pad.t+(1-(v+yMax)/(2*yMax))*(h-pad.t-pad.b);
  ctx.strokeStyle="#232c44";ctx.fillStyle="#94a0ba";ctx.font="11px sans-serif";
  [0,25,50,75,100].forEach(v=>{ctx.beginPath();ctx.moveTo(X(v),pad.t);ctx.lineTo(X(v),h-pad.b);ctx.stroke();ctx.fillText(v,X(v)-6,h-20);});
  [-yMax/2,0,yMax/2].forEach(v=>{ctx.beginPath();ctx.moveTo(pad.l,Y(v));ctx.lineTo(w-pad.r,Y(v));ctx.stroke();ctx.fillText(Math.round(v)+"%",4,Y(v)+4);});
  ctx.fillText("Risk score →",w-92,h-6);ctx.fillText("7d %",4,12);
  // danger quadrant
  ctx.fillStyle="rgba(255,84,112,.07)";ctx.fillRect(X(65),pad.t,X(100)-X(65),Y(0)-pad.t);
  ctx.fillStyle="#ff8fa3";ctx.fillText("hot + fragile",X(66),pad.t+14);
  scatterPoints=[];
  const maxM=Math.max(...tokens.map(t=>t.market_cap||1));
  [...tokens].sort((a,b)=>b.market_cap-a.market_cap).forEach(t=>{
    const x=X(t._risk),y=Y(t.price_change_percentage_7d_in_currency||0),r=4+13*Math.sqrt((t.market_cap||0)/maxM);
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=SEG_COLOR[t._seg]+"cc";ctx.fill();ctx.strokeStyle="#0b0e17";ctx.stroke();
    if(r>11||t._risk>=75){ctx.fillStyle="#e8ecf6";ctx.font="bold 11px sans-serif";ctx.fillText(t.symbol.toUpperCase(),x+r+3,y+4);}
    scatterPoints.push({x,y,r:Math.max(r,10),id:t.id});});
  const hot=tokens.filter(t=>t._risk>=65&&(t.price_change_percentage_7d_in_currency||0)>20);
  const sweet=tokens.filter(t=>t._risk<45&&(t.price_change_percentage_7d_in_currency||0)>10);
  $("#scatterInsight").textContent=`Insight: ${hot.length} token(s) are pumping inside the fragile zone (risk ≥65, +20% in 7d) — momentum there can reverse on one thin exit. ${sweet.length} token(s) sit in the calmer sweet spot (risk <45, +10% in 7d).`;
}
function renderSegments(){
  const segs=["Core","Mid","Long tail","Deep tail"],total=tokens.reduce((a,t)=>a+t.market_cap,0);
  const rows=segs.map(s=>{const g=tokens.filter(t=>t._seg===s);return{s,n:g.length,mcap:g.reduce((a,t)=>a+t.market_cap,0),
    vol:g.reduce((a,t)=>a+t.total_volume,0),avgRisk:g.length?Math.round(g.reduce((a,t)=>a+t._risk,0)/g.length):0};});
  const cv=$("#segments"),[ctx,w,h]=setupCanvas(cv,150);
  let x=0;rows.forEach(r=>{const bw=(r.mcap/total)*(w-2);ctx.fillStyle=SEG_COLOR[r.s];ctx.fillRect(x,34,Math.max(bw-2,0),54);
    if(bw>64){ctx.fillStyle="#0b0e17";ctx.font="bold 12px sans-serif";ctx.fillText(r.s,x+8,58);ctx.fillText((r.mcap/total*100).toFixed(1)+"%",x+8,76);}x+=bw;});
  ctx.fillStyle="#94a0ba";ctx.font="12px sans-serif";ctx.fillText("Market-cap share — the tail is numerous but small; volume share tells the real story ↓",0,16);
  $("#segmentTable").innerHTML=`<table style="min-width:0"><thead><tr><th>Segment</th><th>Tokens</th><th>MCap</th><th>Vol/MCap</th><th>Avg risk</th></tr></thead><tbody>${
    rows.map(r=>`<tr><td><span class="dot" style="background:${SEG_COLOR[r.s]}"></span>${r.s}</td><td>${r.n}</td><td>${fmt$(r.mcap)}</td><td>${r.mcap?(r.vol/r.mcap*100).toFixed(1):0}%</td><td>${r.avgRisk}</td></tr>`).join("")}</tbody></table>`;
  const tail=rows[2],deep=rows[3],core=rows[0];
  $("#segmentInsight").textContent=`Insight: long + deep tail = ${tail.n+deep.n} of ${tokens.length} tokens but only ${((tail.mcap+deep.mcap)/total*100).toFixed(1)}% of market cap, while Core alone holds ${(core.mcap/total*100).toFixed(1)}%. Attention lives in the tail; money still lives in the core.`;
}
function renderStory(){
  const by24=[...tokens].sort((a,b)=>(b.price_change_percentage_24h_in_currency||0)-(a.price_change_percentage_24h_in_currency||0));
  const byLiq=[...tokens].filter(t=>t._seg!=="Core").sort((a,b)=>b._liq-a._liq);
  const danger=[...tokens].sort((a,b)=>b._risk-a._risk);
  const green=tokens.filter(t=>(t.price_change_percentage_24h_in_currency||0)>0).length;
  const items=[
   `Breadth: ${green} of ${tokens.length} Solana-ecosystem tokens are green in 24h — ${green>tokens.length/2?"risk appetite is broad, not just one runner":"green is the exception today; rallies are selective"}.`,
   `Top mover: ${by24[0].name} (${by24[0].symbol.toUpperCase()}) ${pct(by24[0].price_change_percentage_24h_in_currency)} in 24h, risk score ${by24[0]._risk}/100, Vol/MCap ${(by24[0]._liq*100).toFixed(1)}% — ${by24[0]._liq>0.1?"backed by real turnover":"on thin turnover, treat with care"}.`,
   `Most exit-able tail token: ${byLiq[0].name} turns over ${(byLiq[0]._liq*100).toFixed(1)}% of its market cap daily — the easiest long-tail exit in this set.`,
   `Highest risk: ${danger[0].name} scores ${danger[0]._risk}/100 (${pct(danger[0].ath_change_percentage)} from ATH, Vol/MCap ${(danger[0]._liq*100).toFixed(1)}%). Position size accordingly.`,
   `Worst 24h: ${by24[by24.length-1].name} ${pct(by24[by24.length-1].price_change_percentage_24h_in_currency)}. In the long tail, drawdowns compound fast when liquidity is thin.`];
  $("#story").innerHTML="<ul>"+items.map(i=>`<li>${i}</li>`).join("")+"</ul>"+(live?"":'<p class="hint">Generated from sample data — connect a CoinGecko key for the live brief.</p>');
  window._storyText="TailScope — Solana long-tail brief\n• "+items.join("\n• ")+"\nData: CoinGecko API";
}
function filtered(){
  const q=$("#search").value.trim().toLowerCase(),seg=$("#segmentFilter").value,maxR=+$("#maxRisk").value;
  let list=tokens.filter(t=>(!q||t.name.toLowerCase().includes(q)||t.symbol.toLowerCase().includes(q))&&(!seg||t._seg===seg)&&t._risk<=maxR);
  if(preset==="gems")list=list.filter(t=>(t._seg==="Long tail"||t._seg==="Deep tail")&&t._liq>=0.08&&t._risk<60);
  if(preset==="danger")list=list.filter(t=>t._risk>=60||t._liq<0.01);
  if(preset==="momentum")list=list.filter(t=>(t.price_change_percentage_24h_in_currency||0)>5&&(t.price_change_percentage_7d_in_currency||0)>0);
  if(preset==="quiet")list=list.filter(t=>Math.abs(t.price_change_percentage_24h_in_currency||0)<4&&t._liq>=0.05&&t._risk<50);
  if(preset==="watch")list=list.filter(t=>watchlist.has(t.id));
  const key=$("#sortSel").value;
  const val=t=>({market_cap:t.market_cap,risk:t._risk,liquidity:t._liq,change24:t.price_change_percentage_24h_in_currency,change7:t.price_change_percentage_7d_in_currency,volume:t.total_volume}[key]||0);
  return list.sort((a,b)=>val(b)-val(a));
}
function renderTable(){
  const list=filtered(),tb=$("#tokenTable tbody");
  tb.innerHTML=list.map((t,i)=>{const[sig,sc]=signal(t);const rc=t._risk>=65?"#ff5470":t._risk>=45?"#ffb020":"#14f195";
    return`<tr data-id="${t.id}"><td><button class="star ${watchlist.has(t.id)?"on":""}" data-star="${t.id}" title="Watchlist">${watchlist.has(t.id)?"★":"☆"}</button></td>
    <td>${i+1}</td><td><b>${t.name}</b> <span class="muted">${t.symbol.toUpperCase()}</span></td>
    <td><span class="seg" style="color:${SEG_COLOR[t._seg]}">${t._seg}</span></td><td>${fmtPrice(t.current_price)}</td>
    <td class="${cls(t.price_change_percentage_24h_in_currency||0)}">${pct(t.price_change_percentage_24h_in_currency)}</td>
    <td class="${cls(t.price_change_percentage_7d_in_currency||0)}">${pct(t.price_change_percentage_7d_in_currency)}</td>
    <td>${fmt$(t.market_cap)}</td><td>${(t._liq*100).toFixed(1)}%</td>
    <td class="neg">${pct(t.ath_change_percentage)}</td>
    <td><span class="riskbar"><i style="width:${t._risk}%;background:${rc}"></i></span>${t._risk}</td>
    <td class="signal ${sc}">${sig}</td></tr>`;}).join("")||`<tr><td colspan="12" class="muted">No tokens match — loosen filters or star some tokens for the watchlist.</td></tr>`;
  $("#rowCount").textContent=`Showing ${list.length} of ${tokens.length} tokens · ${live?"Live CoinGecko data":"Sample data (illustrative)"}`;
  tb.querySelectorAll("tr[data-id]").forEach(tr=>tr.addEventListener("click",e=>{if(e.target.dataset.star)return;selectToken(tr.dataset.id);}));
  tb.querySelectorAll("[data-star]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.star;
    watchlist.has(id)?watchlist.delete(id):watchlist.add(id);
    localStorage.setItem("tailscope_watch",JSON.stringify([...watchlist]));renderTable();}));
}
function selectToken(id,scroll=true){
  const t=tokens.find(x=>x.id===id);if(!t)return;selectedId=id;
  const p=riskParts(t),[sig,sc]=signal(t);
  $("#detailTitle").textContent=`${t.name} (${t.symbol.toUpperCase()}) — ${t._seg}`;
  $("#detailBody").innerHTML=`
   <div class="detail-grid">
     <div><small>Price</small><b>${fmtPrice(t.current_price)}</b></div>
     <div><small>24h / 7d</small><b><span class="${cls(t.price_change_percentage_24h_in_currency||0)}">${pct(t.price_change_percentage_24h_in_currency)}</span> / <span class="${cls(t.price_change_percentage_7d_in_currency||0)}">${pct(t.price_change_percentage_7d_in_currency)}</span></b></div>
     <div><small>Market cap</small><b>${fmt$(t.market_cap)}</b></div>
     <div><small>24h volume</small><b>${fmt$(t.total_volume)}</b></div>
     <div><small>Vol / MCap</small><b>${(t._liq*100).toFixed(1)}%</b></div>
     <div><small>Risk score</small><b>${t._risk}/100</b></div>
   </div>
   <canvas id="spark" height="140"></canvas>
   <p class="hint">${live?"7-day price (CoinGecko sparkline)":"Illustrative 7-day shape (sample mode)"}</p>
   <p><b>Signal:</b> <span class="${sc}">${sig}</span></p>
   <ul class="formula">
     <li>Thin-exit risk: <b>${p.thin}/40</b> — ${(t._liq*100).toFixed(1)}% of market cap trades daily. ${t._liq<0.02?"Exiting a meaningful position will likely move the price.":t._liq<0.08?"Exit is possible but size matters.":"Healthy turnover for its segment."}</li>
     <li>Volatility risk: <b>${p.vol}/30</b> · Drawdown risk: <b>${p.dd}/20</b> (${pct(t.ath_change_percentage)} from ATH) · Tail-depth risk: <b>${p.tail}/10</b></li>
   </ul>
   <p><a href="https://www.coingecko.com/en/coins/${t.id}" target="_blank" rel="noopener">View on CoinGecko ↗</a></p>`;
  const pts=spark(t),cv=$("#spark"),[ctx,w,h]=setupCanvas(cv,140);
  const mn=Math.min(...pts),mx=Math.max(...pts),X=i=>8+i/(pts.length-1)*(w-16),Y=v=>10+(1-(v-mn)/((mx-mn)||1))*(h-24);
  ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(X(i),Y(v)):ctx.moveTo(X(i),Y(v)));
  ctx.strokeStyle=(t.price_change_percentage_7d_in_currency||0)>=0?"#14f195":"#ff5470";ctx.lineWidth=2;ctx.stroke();
  ctx.lineTo(X(pts.length-1),h-4);ctx.lineTo(X(0),h-4);ctx.closePath();ctx.fillStyle="rgba(20,241,149,.08)";ctx.fill();
  if(scroll)$("#detailCard").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function renderAll(){renderKPIs();renderScatter();renderSegments();renderStory();renderTable();
  $("#modeBadge").textContent=live?"● LIVE · COINGECKO":"● SAMPLE DATA";
  $("#modeBadge").className="badge "+(live?"live":"sample");
  $("#sampleBanner").classList.toggle("hidden",live);
  $("#updatedAt").textContent="Last updated: "+new Date().toLocaleString()+(live?" · Source: CoinGecko /coins/markets (category=solana-ecosystem)":" · Sample snapshot bundled with the repo");}
async function loadLive(){
  const key=localStorage.getItem("tailscope_cg_key"),plan=localStorage.getItem("tailscope_cg_plan")||"demo";
  if(!key){$("#settingsModal").classList.remove("hidden");return;}
  const btn=$("#refreshBtn");btn.textContent="Loading…";btn.disabled=true;
  try{
    const base=plan==="pro"?"https://pro-api.coingecko.com/api/v3":"https://api.coingecko.com/api/v3";
    const headers=plan==="pro"?{"x-cg-pro-api-key":key}:{"x-cg-demo-api-key":key};
    const url=`${base}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d`;
    const res=await fetch(url,{headers});
    if(!res.ok)throw new Error("CoinGecko returned HTTP "+res.status+(res.status===429?" (rate limit — wait a minute)":res.status===401||res.status===403?" (check key / plan selection)":""));
    const data=await res.json();
    if(!Array.isArray(data)||!data.length)throw new Error("Empty response from CoinGecko");
    tokens=enrich(data);live=true;renderAll();
    if(tokens[0])selectToken(tokens[0].id,false);
  }catch(e){alert("Live load failed: "+e.message+"\nStill showing "+(live?"previous live":"sample")+" data.");}
  btn.textContent="↻ Refresh live";btn.disabled=false;
}
function renderWallets(){
  $("#walletList").innerHTML=wallets.map((w,i)=>`<li><span>${w.slice(0,6)}…${w.slice(-6)}</span><span>
   <a href="https://solscan.io/account/${w}" target="_blank" rel="noopener">Solscan ↗</a>
   <button class="btn ghost small" data-delwallet="${i}">Remove</button></span></li>`).join("")||'<li class="muted" style="font-family:inherit">No wallets pinned yet.</li>';
  document.querySelectorAll("[data-delwallet]").forEach(b=>b.addEventListener("click",()=>{
    wallets.splice(+b.dataset.delwallet,1);localStorage.setItem("tailscope_wallets",JSON.stringify(wallets));renderWallets();}));
}
// events
$("#refreshBtn").addEventListener("click",loadLive);
$("#settingsBtn").addEventListener("click",()=>{$("#apiKeyInput").value=localStorage.getItem("tailscope_cg_key")||"";
  $("#planSel").value=localStorage.getItem("tailscope_cg_plan")||"demo";$("#settingsModal").classList.remove("hidden");});
$("#closeSettings").addEventListener("click",()=>$("#settingsModal").classList.add("hidden"));
$("#saveKey").addEventListener("click",()=>{const k=$("#apiKeyInput").value.trim();
  if(k){localStorage.setItem("tailscope_cg_key",k);localStorage.setItem("tailscope_cg_plan",$("#planSel").value);}
  $("#settingsModal").classList.add("hidden");if(k)loadLive();});
$("#clearKey").addEventListener("click",()=>{localStorage.removeItem("tailscope_cg_key");$("#apiKeyInput").value="";});
$("#presets").addEventListener("click",e=>{const b=e.target.closest("[data-preset]");if(!b)return;
  preset=b.dataset.preset;document.querySelectorAll("#presets .chip").forEach(c=>c.classList.toggle("active",c===b));renderTable();});
["search","segmentFilter","sortSel"].forEach(id=>$("#"+id).addEventListener("input",renderTable));
$("#maxRisk").addEventListener("input",e=>{$("#maxRiskVal").textContent=e.target.value;renderTable();});
$("#scatter").addEventListener("click",e=>{const r=e.target.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const hit=[...scatterPoints].reverse().find(p=>Math.hypot(p.x-x,p.y-y)<=p.r);if(hit)selectToken(hit.id);});
$("#copyStory").addEventListener("click",async e=>{try{await navigator.clipboard.writeText(window._storyText||"");
  e.target.textContent="Copied ✓";setTimeout(()=>e.target.textContent="Copy brief",1600);}catch(_){alert(window._storyText);}});
$("#exportCsv").addEventListener("click",()=>{
  const rows=[["name","symbol","segment","price_usd","change_24h_pct","change_7d_pct","market_cap_usd","volume_24h_usd","vol_mcap_pct","ath_change_pct","risk_score"],
   ...filtered().map(t=>[t.name,t.symbol.toUpperCase(),t._seg,t.current_price,t.price_change_percentage_24h_in_currency,t.price_change_percentage_7d_in_currency,t.market_cap,t.total_volume,(t._liq*100).toFixed(2),t.ath_change_percentage,t._risk])];
  const blob=new Blob([rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n")],{type:"text/csv"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="tailscope-solana-long-tail.csv";a.click();URL.revokeObjectURL(a.href);});
$("#walletAdd").addEventListener("click",()=>{
  const v=$("#walletInput").value.trim();
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v)){$("#walletMsg").textContent="⚠ That doesn't look like a Solana address (base58, 32–44 chars, no 0/O/I/l).";return;}
  if(!wallets.includes(v))wallets.push(v);
  localStorage.setItem("tailscope_wallets",JSON.stringify(wallets));$("#walletInput").value="";
  $("#walletMsg").textContent="Pinned ✓ Read-only — TailScope never requests signatures.";renderWallets();});
let resizeT;window.addEventListener("resize",()=>{clearTimeout(resizeT);resizeT=setTimeout(()=>{renderScatter();renderSegments();},200);});

// boot: sample first (instant, offline-safe); auto-live if a key is already saved
tokens=enrich(window.SAMPLE_TOKENS);renderAll();renderWallets();
if(tokens.length)selectToken(tokens[0].id,false);
if(localStorage.getItem("tailscope_cg_key"))loadLive();
