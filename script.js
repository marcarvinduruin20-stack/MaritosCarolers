const KEY="caroling-record-v1";
let S={members:[],entries:[],withdrawals:[]};
try{const raw=localStorage.getItem(KEY);if(raw){const p=JSON.parse(raw);if(p&&Array.isArray(p.members)&&Array.isArray(p.entries)&&Array.isArray(p.withdrawals))S=p}}catch(e){}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const $=id=>document.getElementById(id);
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function peso(c){return "₱"+(c/100).toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function split(cents,names){
const n=names.length,o={};if(!n)return o;
const b=Math.floor(cents/n);let r=cents-b*n;
names.forEach(x=>{o[x]=b+(r>0?1:0);if(r>0)r--});
return o}
function today(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function fdate(s){const d=new Date(s+"T00:00:00");return isNaN(d)?s:d.toLocaleDateString("fil-PH",{month:"short",day:"numeric",year:"numeric"})}
function pending(){return S.entries.filter(e=>!e.wid).sort((a,b)=>a.date.localeCompare(b.date))}
function attChecked(){return [...document.querySelectorAll("#att input:checked")].map(i=>i.value)}

function renderMembers(){
$("members").innerHTML=S.members.length?S.members.map(m=>'<span class="chip">'+esc(m)+'<button class="x" data-rm="'+esc(m)+'">×</button></span>').join(""):'<span class="empty">Magdagdag muna ng miyembro.</span>';
const keep=attChecked();
$("att").innerHTML=S.members.map(m=>'<label><input type="checkbox" value="'+esc(m)+'"'+(keep.includes(m)?" checked":"")+'> '+esc(m)+'</label>').join("");
const cur=$("lsel").value;
$("lsel").innerHTML=S.members.map(m=>'<option'+(m===cur?" selected":"")+'>'+esc(m)+'</option>').join("");
}

function renderPreview(){
const p=attChecked(),a=Math.round(parseFloat($("ramt").value)*100);
if(!p.length||!(a>0)){$("preview").textContent="";return}
const sh=split(a,p),vals=Object.values(sh),mn=Math.min(...vals),mx=Math.max(...vals);
$("preview").textContent=p.length+" present · bahagi bawat isa: "+(mn===mx?peso(mn):peso(mn)+" – "+peso(mx));
}

function renderBalance(){
const tot={},days={};S.members.forEach(m=>{tot[m]=0;days[m]=0});
pending().forEach(e=>{const sh=split(e.amount,e.present);e.present.forEach(n=>{if(n in tot){tot[n]+=sh[n];days[n]++}})});
const sum=Object.values(tot).reduce((a,b)=>a+b,0),pe=pending().reduce((a,e)=>a+e.amount,0);
let h='<div class="row"><div><div class="dim">Kabuuang naka-set aside</div><div class="big">'+peso(pe)+'</div></div></div>';
if(!S.members.length){$("bal").innerHTML=h;return}
h+='<table><tr><th>Miyembro</th><th class="n">Araw na present</th><th class="n">Kasalukuyang bahagi</th></tr>';
S.members.forEach(m=>{h+='<tr><td>'+esc(m)+'</td><td class="n">'+days[m]+'</td><td class="n">'+peso(tot[m])+'</td></tr>'});
h+='</table>';
$("bal").innerHTML=h;
}

const sel=new Set();
function renderPending(){
const list=pending();
for(const id of [...sel])if(!list.some(e=>e.id===id))sel.delete(id);
if(!list.length){$("pending").innerHTML='<div class="empty">Walang naka-set aside.</div>';$("wd").disabled=true;$("wdinfo").textContent="";return}
let h='<table><tr><th></th><th>Petsa</th><th class="n">Halaga</th><th>Present</th><th class="n">Bawat isa</th><th></th></tr>';
list.forEach(e=>{
const sh=Object.values(split(e.amount,e.present));
h+='<tr><td><input type="checkbox" data-sel="'+e.id+'"'+(sel.has(e.id)?" checked":"")+'></td><td>'+fdate(e.date)+'</td><td class="n">'+peso(e.amount)+'</td><td>'+e.present.map(esc).join(", ")+' <span class="dim">('+e.present.length+')</span></td><td class="n">'+(sh.length?peso(Math.min(...sh)):"-")+'</td><td><button class="x" data-del="'+e.id+'">×</button></td></tr>'});
h+='</table><div style="margin-top:8px"><button id="selall">Piliin lahat</button> <button id="selnone">Alisin ang pili</button></div>';
$("pending").innerHTML=h;
$("wd").disabled=sel.size===0;
const t=list.filter(e=>sel.has(e.id)).reduce((a,e)=>a+e.amount,0);
$("wdinfo").textContent=sel.size?sel.size+" araw · "+peso(t):"Pumili ng araw na iwi-withdraw.";
}

function renderLedger(){
const m=$("lsel").value;
if(!m){$("ledger").innerHTML='<div class="empty">Walang miyembro.</div>';return}
const rows=S.entries.slice().sort((a,b)=>a.date.localeCompare(b.date));
if(!rows.length){$("ledger").innerHTML='<div class="empty">Wala pang record.</div>';return}
let tp=0,tw=0,h='<table><tr><th>Petsa</th><th>Present?</th><th class="n">Bahagi</th><th>Status</th></tr>';
rows.forEach(e=>{
const here=e.present.includes(m),sh=here?split(e.amount,e.present)[m]:0;
if(here){if(e.wid)tw+=sh;else tp+=sh}
h+='<tr><td>'+fdate(e.date)+'</td><td>'+(here?"Oo":'<span class="dim">Absent</span>')+'</td><td class="n">'+(here?peso(sh):"-")+'</td><td><span class="tag '+(e.wid?"done":"pend")+'">'+(e.wid?"withdrawn":"set aside")+'</span></td></tr>'});
h+='</table><div style="margin-top:8px">Naka-set aside: <b>'+peso(tp)+'</b> · Nakuha na: <b>'+peso(tw)+'</b></div>';
$("ledger").innerHTML=h;
}

function renderAll(){
const rows=S.entries.slice().sort((a,b)=>b.date.localeCompare(a.date));
if(!rows.length){$("all").innerHTML='<div class="empty">Wala pang record.</div>';return}
let h='<table><tr><th>Petsa</th><th class="n">Halaga</th><th>Present</th><th>Absent</th><th>Status</th></tr>';
rows.forEach(e=>{
const ab=S.members.filter(m=>!e.present.includes(m));
h+='<tr><td>'+fdate(e.date)+'</td><td class="n">'+peso(e.amount)+'</td><td>'+e.present.map(esc).join(", ")+'</td><td class="dim">'+(ab.map(esc).join(", ")||"-")+'</td><td><span class="tag '+(e.wid?"done":"pend")+'">'+(e.wid?"withdrawn":"set aside")+'</span></td></tr>'});
h+='</table>';
$("all").innerHTML=h;
}

function renderWlog(){
if(!S.withdrawals.length){$("wlog").innerHTML='<div class="empty">Wala pang withdrawal.</div>';return}
$("wlog").innerHTML=S.withdrawals.slice().reverse().map(w=>{
const ds=w.entryIds.map(id=>S.entries.find(e=>e.id===id)).filter(Boolean).map(e=>e.date).sort();
const range=ds.length?(ds.length===1?fdate(ds[0]):fdate(ds[0])+" – "+fdate(ds[ds.length-1])):"";
return '<div class="wd"><div>Na-withdraw noong <b>'+fdate(w.date)+'</b> · '+w.entryIds.length+' araw ('+range+') · Kabuuan <b>'+peso(w.total)+'</b></div><div class="pay">'+Object.keys(w.payouts).map(n=>'<span>'+esc(n)+': '+peso(w.payouts[n])+'</span>').join("")+'</div></div>'}).join("");
}

function renderGrid(){
const rows=S.entries.slice().sort((a,b)=>a.date.localeCompare(b.date));
if(!rows.length||!S.members.length){$("grid").innerHTML='<div class="empty">Wala pang record.</div>';return}
let h='<table class="grid"><tr><th>Miyembro</th>'+rows.map(e=>'<th>'+fdate(e.date)+'</th>').join("")+'<th>Kabuuan</th></tr>';
S.members.forEach(m=>{let t=0;h+='<tr><td>'+esc(m)+'</td>'+rows.map(e=>{if(!e.present.includes(m))return '<td class="a">absent</td>';const s=split(e.amount,e.present)[m];t+=s;return '<td class="p">✓ '+peso(s)+'</td>'}).join("")+'<td class="n"><b>'+peso(t)+'</b></td></tr>'});
h+='<tr><td>Nakarolinan</td>'+rows.map(e=>'<td>'+peso(e.amount)+'</td>').join("")+'<td class="n"><b>'+peso(rows.reduce((a,e)=>a+e.amount,0))+'</b></td></tr>';
h+='<tr><td>Status</td>'+rows.map(e=>'<td><span class="tag '+(e.wid?"done":"pend")+'">'+(e.wid?"withdrawn":"set aside")+'</span></td>').join("")+'<td></td></tr></table>';
$("grid").innerHTML=h}

function renderAllViews(){renderMembers();renderPreview();renderBalance();renderPending();renderGrid();renderLedger();renderAll();renderWlog()}

function showTab(n){$("v1").hidden=n!==1;$("v2").hidden=n!==2;$("t1").classList.toggle("on",n===1);$("t2").classList.toggle("on",n===2);window.scrollTo(0,0)}
$("t1").onclick=()=>showTab(1);
$("t2").onclick=()=>showTab(2);

function doWithdraw(ids){
const ents=S.entries.filter(e=>ids.includes(e.id)&&!e.wid);
if(!ents.length)return null;
const pay={};
ents.forEach(e=>{const sh=split(e.amount,e.present);e.present.forEach(n=>{pay[n]=(pay[n]||0)+sh[n]})});
const w={id:uid(),date:today(),entryIds:ents.map(e=>e.id),payouts:pay,total:ents.reduce((a,e)=>a+e.amount,0)};
S.withdrawals.push(w);ents.forEach(e=>{e.wid=w.id});
return w}

function addMember(){
const v=$("mname").value.trim();
if(!v)return;
if(S.members.some(m=>m.toLowerCase()===v.toLowerCase())){alert("Nandiyan na ang pangalang iyan.");return}
S.members.push(v);$("mname").value="";persist();renderAllViews()}

$("madd").onclick=addMember;
$("mname").onkeydown=e=>{if(e.key==="Enter")addMember()};
$("members").onclick=e=>{
const n=e.target.getAttribute("data-rm");
if(n===null)return;
if(S.entries.some(x=>x.present.includes(n))){alert("May record na si "+n+". Hindi na siya pwedeng alisin para buo ang history.");return}
S.members=S.members.filter(m=>m!==n);persist();renderAllViews()};
$("allp").onclick=()=>{document.querySelectorAll("#att input").forEach(i=>i.checked=true);renderPreview()};
$("nonep").onclick=()=>{document.querySelectorAll("#att input").forEach(i=>i.checked=false);renderPreview()};
$("att").onchange=renderPreview;
$("ramt").oninput=renderPreview;
$("lsel").onchange=renderLedger;

$("save").onclick=()=>{
const date=$("rdate").value,a=Math.round(parseFloat($("ramt").value)*100),p=attChecked();
const mode=document.querySelector('input[name="mode"]:checked').value;
if(!date){alert("Pumili ng petsa.");return}
if(!(a>0)){alert("Ilagay ang halaga ng nakarolinan.");return}
if(!p.length){alert("Pumili ng kahit isang present.");return}
const e={id:uid(),date:date,amount:a,present:p,wid:null};
S.entries.push(e);
if(mode==="withdraw")doWithdraw([e.id]);
$("ramt").value="";
persist();renderAllViews()};

$("pending").onclick=e=>{
const t=e.target,s=t.getAttribute("data-sel"),d=t.getAttribute("data-del");
if(s){if(t.checked)sel.add(s);else sel.delete(s);renderPending();return}
if(d){if(confirm("Burahin ang record na ito?")){S.entries=S.entries.filter(x=>x.id!==d);persist();renderAllViews()}return}
if(t.id==="selall"){pending().forEach(x=>sel.add(x.id));renderPending()}
if(t.id==="selnone"){sel.clear();renderPending()}};

$("wd").onclick=()=>{
const ids=[...sel],ents=S.entries.filter(x=>ids.includes(x.id));
const pay={};ents.forEach(x=>{const sh=split(x.amount,x.present);x.present.forEach(n=>{pay[n]=(pay[n]||0)+sh[n]})});
const msg=Object.keys(pay).map(n=>n+": "+peso(pay[n])).join("\n");
if(!confirm("I-withdraw ang "+ents.length+" araw?\n\n"+msg))return;
doWithdraw(ids);sel.clear();persist();renderAllViews()};

$("exp").onclick=()=>{
const b=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});
const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="caroling-record-backup.json";a.click()};
$("imp").onchange=ev=>{
const f=ev.target.files[0];if(!f)return;
const r=new FileReader();
r.onload=()=>{try{const p=JSON.parse(r.result);
if(!p||!Array.isArray(p.members)||!Array.isArray(p.entries)||!Array.isArray(p.withdrawals))throw 0;
if(!confirm("Papalitan nito ang kasalukuyang data. Tuloy?"))return;
S=p;sel.clear();persist();renderAllViews()}catch(x){alert("Hindi valid ang backup file.")}};
r.readAsText(f)};

$("rdate").value=today();
renderAllViews();

$("reset").onclick=()=>{
if(!confirm("Remove all the records ng Maritos records Tuloy?"))return;
S.entries=[];S.withdrawals=[];sel.clear();persist();renderAllViews()};

function csvCell(v){
v=String(v);
if(/[",\n]/.test(v))v='"'+v.replace(/"/g,'""')+'"';
return v}

$("csv").onclick=()=>{
const rows=S.entries.slice().sort((a,b)=>a.date.localeCompare(b.date));
const head=["Petsa","Halaga","Status"].concat(S.members);
const lines=[head.map(csvCell).join(",")];
rows.forEach(e=>{
const sh=split(e.amount,e.present);
const line=[e.date,(e.amount/100).toFixed(2),e.wid?"withdrawn":"set aside"];
S.members.forEach(m=>{line.push(e.present.includes(m)?(sh[m]/100).toFixed(2):"absent")});
lines.push(line.map(csvCell).join(","))});
const tot=["Kabuuan",(rows.reduce((a,e)=>a+e.amount,0)/100).toFixed(2),""];
S.members.forEach(m=>{
let t=0;
rows.forEach(e=>{if(e.present.includes(m))t+=split(e.amount,e.present)[m]});
tot.push((t/100).toFixed(2))});
lines.push(tot.map(csvCell).join(","));
const b=new Blob(["\uFEFF"+lines.join("\n")],{type:"text/csv;charset=utf-8"});
const a=document.createElement("a");
a.href=URL.createObjectURL(b);
a.download="caroling-records.csv";
a.click()};

$("print").onclick=()=>window.print();