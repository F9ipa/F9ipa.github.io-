// ===== البيانات من الـ Bookmark، محفوظة في الـ Worker =====
let SNAP = null;
const BM = "javascript:(async()=>{try{const d=n=>new Date(Date.now()+108e5+n*864e5).toISOString().slice(0,10)+'T00:00:00.000+03:00',from=d(-2),to=d(2),f=`STODateTime ge ${from} and STODateTime lt ${to} and PublicRemark/Code ne 'NOP' and tolower(InternationalStatus) eq 'international'`,all=[];let n=0;for(let i=0;i<30;i++){const r=await fetch('/ext-api/flightsearch/flights?$filter='+encodeURIComponent(f)+'&$orderby=STODateTime&$top=300&$skip='+all.length+'&$count=true');if(!r.ok)throw r.status;const j=await r.json();n=j['@odata.count'];all.push(...j.value);if(!j.value.length||all.length>=n)break}if(all.length<n)throw 'incomplete';const pick=(o,k)=>Object.fromEntries(k.map(x=>[x,o[x]]));const s=JSON.stringify({from,to,at:Date.now(),value:all.map(x=>pick(x,['FlightNumber','FullFlightNumber','FlightNature','Terminal','STODateTime','EarlyOrDelayedDateTime','PublicRemark','RouteOriginAirport','RouteDestinationAirport','Resources']))});if(window.opener){opener.postMessage({kaia:s},'*');alert('تم الإرسال: '+all.length+' رحلة')}else{document.body.innerText=s;alert('انسخ كل النص والصقه في اللوحة')}}catch(e){alert('تعذر الجلب: '+e)}})()";

function flightsFor(w){
  if(!SNAP || w.start < Date.parse(SNAP.from) || w.end > Date.parse(SNAP.to)) throw new Error("no data");
  return SNAP.value.filter(f => String(f.FlightNature).toLowerCase() === NATURES[CTX.nat].api && TERMS[CTX.term].api.includes(f.Terminal));
}
async function pull(){
  try{
    const r = await fetch(WORKER_URL + "/data");
    if(r.ok){ const s = await r.json(); if(!SNAP || s.at > SNAP.at) SNAP = s; }
  }catch(e){}
}
function showSnap(){
  if(!cur) return;
  $("fb").hidden = false;
  try{
    render(flightsFor(shiftWindow(cur)), cur);
    hasReport = true;
    setStatus("بيانات " + ymd(SNAP.at) + " الساعة " + t12(SNAP.at), Date.now() - SNAP.at > 15 * MIN ? "o" : "g");
  }catch(e){
    $("out").innerHTML = "";
    setStatus("لا توجد بيانات لهذه الفترة، حدّثها من الزر تحت.", "o");
  }
}
refresh = async function(){ await pull(); showSnap(); };
shiftCount = async (k, now) => { await pull(); const w = shiftWindow(k, now); return countIn(flightsFor(w), w); };
dayCount = async w => { await pull(); return countIn(flightsFor(w), w); };

async function upload(text){
  let key = "";
  try{ key = localStorage.getItem("kaiaKey") || ""; }catch(e){}
  if(!key) key = prompt("مفتاح الرفع (اتركه فاضي للعرض على جهازك فقط)") || "";
  if(!key) return;
  try{
    const r = await fetch(WORKER_URL + "/data", {method:"POST", headers:{"x-key":key}, body:text});
    if(r.status === 401){ try{ localStorage.removeItem("kaiaKey"); }catch(e){} alert("المفتاح غير صحيح"); return; }
    if(!r.ok) throw r.status;
    try{ localStorage.setItem("kaiaKey", key); }catch(e){}
  }catch(e){ alert("ما انحفظت البيانات في الـ Worker: " + e); }
}
handle = function(text){
  try{
    const s = JSON.parse(String(text).trim());
    if(!Array.isArray(s.value) || !s.from || !s.to) throw 0;
    SNAP = s; waiting = false; busyCache = null; weekCache = null;
    upload(String(text).trim());
    showSnap();
    return true;
  }catch(e){ setStatus("النص غير صحيح، استخدم الـ Bookmark الجديد.", "r"); return false; }
};
$("rf").onclick = () => refresh();
$("pop").onclick = () => { waiting = true; window.open("https://www.kaia.sa/ext-api/flightsearch/flights?$top=1", "kaia_data"); };
$("fb").querySelector("h2").textContent = "تحديث البيانات";
$("fb").querySelector("p.note").textContent = "افتح صفحة البيانات، وبعد ما تظهر شغّل الـ Bookmark.";
$("fb").querySelector("code").textContent = BM;
