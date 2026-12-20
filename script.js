const KEY="caroling-record-v1";
let S={v:2,members:[],entries:[],events:[]};
try{const raw=localStorage.getItem(KEY);if(raw){const p=JSON.parse(raw);if(p&&Array.isArray(p.members)&&Array.isArray(p.entries))S=p}}catch(e){}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const $=id=>document.getElementById(id);
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function peso(c){return "₱"+(c/100).toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2})}
function sgn(c){return (c>0?"+":c<0?"−":"")+peso(Math.abs(c))}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function split(cents,names){
const n=names.length,o={};if(!n)return o;
const b=Math.floor(cents/n);let r=cents-b*n;
names.forEach(x=>{o[x]=b+(r>0?1:0);if(r>0)r--});
return o}
function today(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function fdate(s){const d=new Date(s+"T00:00:00");return isNaN(d)?s:d.toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"})}
function attChecked(){return [...document.querySelectorAll("#att input:checked")].map(i=>i.value)}
function efChecked(){return [...document.querySelectorAll("#efrom input:checked")].map(i=>i.value)}
function byDate(a,b){return a.date.localeCompare(b.date)}

function daysSince(d){return Math.floor((new Date(today()+"T00:00:00")-new Date(d+"T00:00:00"))/86400000)}
function migrate(){
if(S.v===2&&Array.isArray(S.events))return;
S.events=S.events||[];
(S.withdrawals||[]).forEach(w=>{
Object.keys(w.payouts||{}).forEach(n=>{
const x={id:uid(),type:"withdraw",date:w.date,member:n,entryIds:w.entryIds.slice(),gross:w.payouts[n],amount:w.payouts[n],note:"",void:false};
S.events.push(x);
w.entryIds.forEach(id=>{const e=S.entries.find(z=>z.id===id);if(e&&e.present.includes(n)){e.taken=e.taken||{};e.taken[n]=x.id}})})});
S.entries.forEach(e=>{delete e.wid;e.taken=e.taken||{}});
delete S.withdrawals;
S.v=2}
migrate();

function live(type){return S.events.filter(x=>x.type===type&&!x.void)}
function shareOf(e,m){return e.present.includes(m)?split(e.amount,e.present)[m]:0}
function earned(m){return S.entries.reduce((a,e)=>a+shareOf(e,m),0)}
function withdrawn(m){return live("withdraw").filter(x=>x.member===m).reduce((a,x)=>a+x.amount,0)}
function adj(m){return S.events.filter(x=>!x.void&&x.moves).reduce((a,x)=>a+(x.moves[m]||0),0)}
function bal(m){return earned(m)-withdrawn(m)+adj(m)}
function pendDays(m){return S.entries.filter(e=>e.present.includes(m)&&!(e.taken&&e.taken[m])).sort(byDate)}
function fund(){return live("levy").reduce((a,x)=>a+x.total,0)-live("spend").reduce((a,x)=>a+x.amount,0)}

function makeWithdraw(m,ids){
const ents=pendDays(m).filter(e=>ids.includes(e.id));
if(!ents.length)return null;
const gross=ents.reduce((a,e)=>a+shareOf(e,m),0);
const amount=Math.max(0,Math.min(gross,bal(m)));
const x={id:uid(),type:"withdraw",date:today(),member:m,entryIds:ents.map(e=>e.id),gross:gross,amount:amount,note:"",void:false};
S.events.push(x);
ents.forEach(e=>{e.taken=e.taken||{};e.taken[m]=x.id});
x.after=bal(m);
return x}

function renderMembers(){
$("members").innerHTML=S.members.length?S.members.map(m=>'<span class="chip">'+esc(m)+'<button class="x" data-rm="'+esc(m)+'">×</button></span>').join(""):'<span class="empty">Add a member first.</span>';
const keep=attChecked(),keepF=efChecked();
$("att").innerHTML=S.members.map(m=>'<label><input type="checkbox" value="'+esc(m)+'"'+(keep.includes(m)?" checked":"")+'> '+esc(m)+'</label>').join("");
$("efrom").innerHTML=S.members.map(m=>'<label><input type="checkbox" value="'+esc(m)+'"'+(keepF.includes(m)?" checked":"")+'> '+esc(m)+'</label>').join("");
const opts=S.members.map(m=>'<option>'+esc(m)+'</option>').join("");
["lsel","wsel","eto"].forEach(id=>{const c=$(id).value;$(id).innerHTML=opts;if(S.members.includes(c))$(id).value=c});
}

function renderPreview(){
const p=attChecked(),a=Math.round(parseFloat($("ramt").value)*100);
if(!p.length||!(a>0)){$("preview").textContent="";return}
const sh=split(a,p),vals=Object.values(sh),mn=Math.min(...vals),mx=Math.max(...vals);
$("preview").textContent=p.length+" present · each gets: "+(mn===mx?peso(mn):peso(mn)+" – "+peso(mx));
}

function renderBalance(){
if(!S.members.length){$("bal").innerHTML=$("bal2").innerHTML='<div class="empty">No members yet.</div>';return}
let a=0,b=0,c=0,d=0;
let h='<table><tr><th>Member</th><th class="n">Earned</th><th class="n">Withdrawn</th><th class="n">Effort / Deductions</th><th class="n">Remaining</th></tr>';
S.members.forEach(m=>{
const k=earned(m),w=withdrawn(m),j=adj(m),r=k-w+j;
a+=k;b+=w;c+=j;d+=r;
h+='<tr><td>'+esc(m)+'</td><td class="n">'+peso(k)+'</td><td class="n">'+peso(w)+'</td><td class="n">'+sgn(j)+'</td><td class="n"><b>'+peso(r)+'</b></td></tr>'});
h+='<tr><td><b>Total</b></td><td class="n">'+peso(a)+'</td><td class="n">'+peso(b)+'</td><td class="n">'+sgn(c)+'</td><td class="n"><b>'+peso(d)+'</b></td></tr></table>';
const top='<div class="row"><div><div class="dim">Total remaining</div><div class="big">'+peso(d)+'</div></div><div><div class="dim">Group fund</div><div class="big">'+peso(fund())+'</div></div></div>';
$("bal").innerHTML=$("bal2").innerHTML=top+'<div class="scroll">'+h+'</div>';
renderFund();
}

const sel=new Set();
function renderFund(){
$("fundamt").textContent=peso(fund());
const g=S.goal;
if(!g||!(g.amount>0)){$("goalbox").innerHTML="";return}
const f=Math.max(0,fund()),pct=Math.min(100,Math.round(f/g.amount*100));
$("goalbox").innerHTML='<div class="bar"><i style="width:'+pct+'%"></i></div><div class="dim small">'+esc(g.name||"Goal")+': '+peso(f)+' of '+peso(g.amount)+' ('+pct+'%)'+(f<g.amount?' · '+peso(g.amount-f)+' to go':' · goal reached')+'</div>'}

function renderBackupNote(){
const el=$("bnote");
if(!S.lastBackup){el.textContent=S.entries.length?"No backup yet. Download one now.":"";el.className=S.entries.length?"warnbox":"dim";return}
const d=daysSince(S.lastBackup);
el.textContent="Last backup: "+fdate(S.lastBackup)+(d>7?" ("+d+" days ago, consider a new one)":"");
el.className=d>7?"warnbox":"dim"}

function renderWd(){
const m=$("wsel").value;
if(!m){$("wlist").innerHTML='<div class="empty">Add a member first.</div>';$("wd").disabled=true;$("wdinfo").textContent="";return}
const list=pendDays(m);
for(const id of [...sel])if(!list.some(e=>e.id===id))sel.delete(id);
if(!list.length){$("wlist").innerHTML='<div class="empty">'+esc(m)+' has no pending days.</div>';$("wd").disabled=true;$("wdinfo").textContent="";return}
let h='<table><tr><th></th><th>Date</th><th class="n">'+esc(m)+'\'s share</th></tr>';
list.forEach(e=>{h+='<tr><td><input type="checkbox" data-sel="'+e.id+'"'+(sel.has(e.id)?" checked":"")+'></td><td>'+fdate(e.date)+'</td><td class="n">'+peso(shareOf(e,m))+'</td></tr>'});
h+='</table><div style="margin-top:8px"><button id="selall">Select all</button> <button id="selnone">Clear selection</button></div>';
$("wlist").innerHTML=h;
$("wd").disabled=sel.size===0;
const g=list.filter(e=>sel.has(e.id)).reduce((a,e)=>a+shareOf(e,m),0);
$("wdinfo").textContent=sel.size?sel.size+" day(s) · will receive: "+peso(Math.max(0,Math.min(g,bal(m)))):"Select the days to withdraw.";
}

function renderLedger(){
const m=$("lsel").value;
if(!m){$("ledger").innerHTML='<div class="empty">No members yet.</div>';return}
const rows=S.entries.filter(e=>e.present.includes(m)).sort(byDate);
if(!rows.length){$("ledger").innerHTML='<div class="empty">No records yet.</div>';return}
let h='<table><tr><th>Date</th><th class="n">Share</th><th>Status</th></tr>';
rows.forEach(e=>{const t=e.taken&&e.taken[m];h+='<tr><td>'+fdate(e.date)+'</td><td class="n">'+peso(shareOf(e,m))+'</td><td><span class="tag '+(t?"done":"pend")+'">'+(t?"withdrawn":"pending")+'</span></td></tr>'});
h+='</table><div style="margin-top:8px">Earned: <b>'+peso(earned(m))+'</b> · Withdrawn: <b>'+peso(withdrawn(m))+'</b> · Effort/Deductions: <b>'+sgn(adj(m))+'</b> · Remaining: <b>'+peso(bal(m))+'</b></div>';
$("ledger").innerHTML=h;
}

function renderAll(){
const rows=S.entries.slice().sort((a,b)=>b.date.localeCompare(a.date));
if(!rows.length){$("all").innerHTML='<div class="empty">No records yet.</div>';return}
let h='<table><tr><th>Date</th><th class="n">Amount</th><th>Present</th><th>Absent</th><th>Withdrawn</th><th></th></tr>';
rows.forEach(e=>{
const ab=S.members.filter(m=>!e.present.includes(m)),tk=Object.keys(e.taken||{}).length;
h+='<tr><td>'+fdate(e.date)+'</td><td class="n">'+peso(e.amount)+'</td><td>'+e.present.map(esc).join(", ")+'</td><td class="dim">'+(ab.map(esc).join(", ")||"-")+'</td><td><span class="tag '+(tk?"done":"pend")+'">'+tk+"/"+e.present.length+'</span></td><td>'+(tk?"":'<button class="x" data-del="'+e.id+'">×</button>')+'</td></tr>'});
h+='</table>';
$("all").innerHTML=h;
}

function renderGrid(){
const rows=S.entries.slice().sort(byDate);
if(!rows.length||!S.members.length){$("grid").innerHTML='<div class="empty">No records yet.</div>';return}
let h='<table class="grid"><tr><th>Member</th>'+rows.map(e=>'<th>'+fdate(e.date)+'</th>').join("")+'<th>Total</th></tr>';
S.members.forEach(m=>{let t=0;h+='<tr><td>'+esc(m)+'</td>'+rows.map(e=>{if(!e.present.includes(m))return '<td class="a">absent</td>';const s=shareOf(e,m);t+=s;return '<td class="p">✓ '+peso(s)+(e.taken&&e.taken[m]?' <span class="w">W</span>':'')+'</td>'}).join("")+'<td class="n"><b>'+peso(t)+'</b></td></tr>'});
h+='<tr><td>Collected</td>'+rows.map(e=>'<td>'+peso(e.amount)+'</td>').join("")+'<td class="n"><b>'+peso(rows.reduce((a,e)=>a+e.amount,0))+'</b></td></tr></table>';
$("grid").innerHTML=h}

function renderEvents(){
if(!S.events.length){$("evlog").innerHTML='<div class="empty">No activity yet.</div>';return}
$("evlog").innerHTML=S.events.slice().reverse().map(x=>{
let t;
if(x.type==="withdraw")t='<b>Withdrawal</b> · '+esc(x.member)+' · '+peso(x.amount)+' · '+x.entryIds.length+' day(s)';
else if(x.type==="effort")t='<b>Effort</b> · '+peso(x.amount)+' to '+esc(x.member)+' from '+x.from.map(esc).join(", ");
else if(x.type==="levy"){t='<b>Deduction '+x.percent+'%</b> ('+(x.method==="equal"?"equal amount":x.method==="own"?"own earnings":"remaining balance")+') for '+esc(x.purpose||"group fund")+' · total '+peso(x.total);
if(x.owed&&Object.keys(x.owed).length)t+=' · short: '+Object.keys(x.owed).map(n=>esc(n)+' '+peso(x.owed[n])).join(", ");}
else t='<b>Fund expense</b> · '+peso(x.amount);
if(x.note)t+=' · <span class="dim">'+esc(x.note)+'</span>';
const btn=x.void?'':'<div class="row" style="margin:6px 0 0">'+(x.type==="withdraw"?'<button data-rc="'+x.id+'">Receipt</button>':'')+'<button class="x" data-undo="'+x.id+'">Undo</button></div>';
return '<div class="wd"><div class="'+(x.void?"void":"")+'">'+fdate(x.date)+' · '+t+'</div>'+(x.void?'<span class="tag done">voided</span>':'')+btn+'</div>'}).join("");
}

function levyCalc(p,meth){
const maxE=Math.max(0,...S.members.map(earned));
const moves={},owed={};let tot=0;
S.members.forEach(m=>{
const want=Math.round((meth==="equal"?maxE:earned(m))*p/100);
const take=Math.max(0,Math.min(want,bal(m)));
if(take>0){moves[m]=-take;tot+=take}
if(want>take)owed[m]=want-take});
return {moves:moves,owed:owed,total:tot}}

function syncTarget(){
const t=Math.round(parseFloat($("ltarget").value)*100);
if(!(t>0)||!S.members.length)return;
const meth=$("lmeth").value;
const base=meth==="equal"?Math.max(0,...S.members.map(earned))*S.members.length:S.members.reduce((a,m)=>a+earned(m),0);
if(base<=0)return;
$("lpct").value=Math.min(100,Math.ceil(t/base*10000)/100)}

function renderLevyPreview(){
const p=parseFloat($("lpct").value);
if(!(p>0&&p<=100)||!S.members.length){$("lprev").innerHTML="";return}
const r=levyCalc(p,$("lmeth").value);
let h='<table><tr><th>Member</th><th class="n">Pays</th><th class="n">Short</th></tr>';
S.members.forEach(m=>{h+='<tr><td>'+esc(m)+'</td><td class="n">'+peso(-(r.moves[m]||0))+'</td><td class="n">'+(r.owed[m]?peso(r.owed[m]):"-")+'</td></tr>'});
h+='<tr><td><b>Total</b></td><td class="n"><b>'+peso(r.total)+'</b></td><td></td></tr></table>';
$("lprev").innerHTML=h}

function renderAllViews(){renderMembers();renderPreview();renderBalance();renderWd();renderGrid();renderLedger();renderAll();renderEvents();renderLevyPreview();renderBackupNote()}

function showTab(n){
[1,2,3].forEach(i=>{$("v"+i).hidden=i!==n;$("t"+i).classList.toggle("on",i===n)});
window.scrollTo(0,0)}
$("t1").onclick=()=>showTab(1);
$("t2").onclick=()=>showTab(2);
$("t3").onclick=()=>showTab(3);

function showReceipt(x){
const m=x.member;
const ents=x.entryIds.map(id=>S.entries.find(e=>e.id===id)).filter(Boolean).sort(byDate);
const gross=x.gross!=null?x.gross:x.amount;
let h='<h2>Withdrawal Receipt</h2><div class="dim">Maritos Carolers Record</div>';
h+='<p><b>'+esc(m)+'</b><br>Date: '+fdate(x.date)+'<br>No.: '+x.id.slice(-6).toUpperCase()+(x.void?'<br><b>VOID</b>':'')+'</p>';
h+='<table><tr><th>Caroling day</th><th class="n">Earned</th></tr>';
ents.forEach(e=>{h+='<tr><td>'+fdate(e.date)+'</td><td class="n">'+peso(shareOf(e,m))+'</td></tr>'});
h+='<tr><td><b>Subtotal of selected days</b></td><td class="n"><b>'+peso(gross)+'</b></td></tr>';
if(gross!==x.amount)h+='<tr><td>Deductions / adjustments</td><td class="n">−'+peso(gross-x.amount)+'</td></tr>';
h+='<tr><td><b>Received</b></td><td class="n"><b>'+peso(x.amount)+'</b></td></tr></table>';
if(x.after!=null)h+='<p class="dim">Remaining balance after: '+peso(x.after)+'</p>';
h+='<p style="margin-top:28px">Signature: ______________________</p>';
$("rbody").innerHTML=h;
$("receipt").hidden=false}
$("rclose").onclick=()=>{$("receipt").hidden=true};
$("rprint").onclick=()=>{document.body.classList.add("rp");window.print();setTimeout(()=>document.body.classList.remove("rp"),600)};
window.onafterprint=()=>document.body.classList.remove("rp");

function addMember(){
const v=$("mname").value.trim();
if(!v)return;
if(S.members.some(m=>m.toLowerCase()===v.toLowerCase())){alert("That name already exists.");return}
S.members.push(v);$("mname").value="";persist();renderAllViews()}

$("madd").onclick=addMember;
$("mname").onkeydown=e=>{if(e.key==="Enter")addMember()};
$("members").onclick=e=>{
const n=e.target.getAttribute("data-rm");
if(n===null)return;
if(S.entries.some(x=>x.present.includes(n))||S.events.some(x=>x.member===n||(x.moves&&n in x.moves))){alert(n+" already has records and cannot be removed, so the history stays complete.");return}
S.members=S.members.filter(m=>m!==n);persist();renderAllViews()};
$("allp").onclick=()=>{document.querySelectorAll("#att input").forEach(i=>i.checked=true);renderPreview()};
$("nonep").onclick=()=>{document.querySelectorAll("#att input").forEach(i=>i.checked=false);renderPreview()};
$("efall").onclick=()=>{document.querySelectorAll("#efrom input").forEach(i=>i.checked=true)};
$("efnone").onclick=()=>{document.querySelectorAll("#efrom input").forEach(i=>i.checked=false)};
$("att").onchange=renderPreview;
$("ramt").oninput=renderPreview;
$("lsel").onchange=renderLedger;
$("wsel").onchange=()=>{sel.clear();renderWd()};

$("save").onclick=()=>{
const date=$("rdate").value,a=Math.round(parseFloat($("ramt").value)*100),p=attChecked();
const mode=document.querySelector('input[name="mode"]:checked').value;
if(!date){alert("Choose a date.");return}
if(!(a>0)){alert("Enter the amount collected.");return}
if(!p.length){alert("Select at least one person present.");return}
const e={id:uid(),date:date,amount:a,present:p,taken:{}};
S.entries.push(e);
if(mode==="withdraw")p.forEach(m=>makeWithdraw(m,[e.id]));
$("ramt").value="";
persist();renderAllViews()};

$("wlist").onclick=e=>{
const t=e.target,s=t.getAttribute("data-sel");
if(s){if(t.checked)sel.add(s);else sel.delete(s);renderWd();return}
const m=$("wsel").value;
if(t.id==="selall"){pendDays(m).forEach(x=>sel.add(x.id));renderWd()}
if(t.id==="selnone"){sel.clear();renderWd()}};

$("all").onclick=e=>{
const d=e.target.getAttribute("data-del");
if(d&&confirm("Delete this record?")){S.entries=S.entries.filter(x=>x.id!==d);persist();renderAllViews()}};

$("wd").onclick=()=>{
const m=$("wsel").value,ids=[...sel];
const ents=pendDays(m).filter(e=>ids.includes(e.id));
if(!ents.length)return;
const g=ents.reduce((a,e)=>a+shareOf(e,m),0),amt=Math.max(0,Math.min(g,bal(m)));
if(!confirm("Withdraw for "+m+": "+peso(amt)+" ("+ents.length+" day(s))?"))return;
const x=makeWithdraw(m,ids);
sel.clear();persist();renderAllViews();
if(x)showReceipt(x)};

$("eadd").onclick=()=>{
const to=$("eto").value,a=Math.round(parseFloat($("eamt").value)*100);
const from=efChecked().filter(n=>n!==to);
if(!to){alert("Choose who receives it.");return}
if(!(a>0)){alert("Enter an amount.");return}
if(!from.length){alert("Choose who it is taken from.");return}
const sh=split(a,from);
for(const n of from){if(bal(n)<sh[n]){alert(n+" does not have enough remaining ("+peso(bal(n))+") to cover "+peso(sh[n])+".");return}}
const moves={};from.forEach(n=>{moves[n]=-sh[n]});moves[to]=a;
S.events.push({id:uid(),type:"effort",date:today(),member:to,amount:a,from:from,moves:moves,note:$("enote").value.trim(),void:false});
$("eamt").value="";$("enote").value="";
persist();renderAllViews()};

$("lpct").oninput=()=>{$("ltarget").value="";renderLevyPreview()};
$("ltarget").oninput=()=>{syncTarget();renderLevyPreview()};
$("lmeth").onchange=()=>{syncTarget();renderLevyPreview()};

$("ladd").onclick=()=>{
const p=parseFloat($("lpct").value),pur=$("lpur").value.trim(),meth=$("lmeth").value;
if(!(p>0&&p<=100)){alert("Enter a percent from 0 to 100.");return}
const r=levyCalc(p,meth);
if(r.total<=0){alert("Nothing to collect. Members have no remaining balance.");return}
const short=Object.keys(r.owed).length;
if(!confirm("Collect "+peso(r.total)+" for the group fund."+(short?"\n"+short+" member(s) cannot cover their full share.":"")+"\n\nContinue?"))return;
S.events.push({id:uid(),type:"levy",date:today(),member:null,method:meth,percent:p,purpose:pur,total:r.total,moves:r.moves,owed:r.owed,note:"",void:false});
$("lpct").value="";$("ltarget").value="";$("lpur").value="";
persist();renderAllViews()};

$("gadd").onclick=()=>{
const a=Math.round(parseFloat($("gamt").value)*100);
if(!(a>0)){S.goal=null}else{S.goal={name:$("gname").value.trim(),amount:a}}
$("gamt").value="";$("gname").value="";
persist();renderAllViews()};

$("sadd").onclick=()=>{
const a=Math.round(parseFloat($("samt").value)*100);
if(!(a>0)){alert("Enter an amount.");return}
if(a>fund()){alert("Not enough in the group fund ("+peso(fund())+").");return}
S.events.push({id:uid(),type:"spend",date:today(),member:null,amount:a,note:$("snote").value.trim(),void:false});
$("samt").value="";$("snote").value="";
persist();renderAllViews()};

$("evlog").onclick=e=>{
const u=e.target.getAttribute("data-undo"),r=e.target.getAttribute("data-rc");
if(r){const x=S.events.find(y=>y.id===r);if(x)showReceipt(x);return}
if(!u)return;
const x=S.events.find(y=>y.id===u);
if(!x||!confirm("Undo this action? It stays in the timeline marked as voided."))return;
x.void=true;
if(x.type==="effort"||x.type==="levy"){
if(S.members.some(m=>bal(m)<0)){x.void=false;alert("Cannot undo because a member's remaining balance would go negative. Undo the later withdrawal first.");return}}
if(x.type==="spend"&&fund()<0){x.void=false;alert("Cannot undo because the group fund would go negative.");return}
if(x.type==="withdraw")x.entryIds.forEach(id=>{const en=S.entries.find(z=>z.id===id);if(en&&en.taken&&en.taken[x.member]===x.id)delete en.taken[x.member]});
persist();renderAllViews()};

$("exp").onclick=()=>{
const b=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});
const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="caroling-record-backup.json";a.click();S.lastBackup=today();persist();renderBackupNote()};
$("imp").onchange=ev=>{
const f=ev.target.files[0];if(!f)return;
const r=new FileReader();
r.onload=()=>{try{const p=JSON.parse(r.result);
if(!p||!Array.isArray(p.members)||!Array.isArray(p.entries))throw 0;
if(!confirm("This will replace the current data. Continue?"))return;
S=p;migrate();sel.clear();persist();renderAllViews()}catch(x){alert("This is not a valid backup file.")}};
r.readAsText(f)};

$("rdate").value=today();
renderAllViews();

$("reset").onclick=()=>{
if(!confirm("Remove all records? Members will be kept."))return;
S.entries=[];S.events=[];sel.clear();persist();renderAllViews()};

function csvCell(v){
v=String(v);
if(/[",\n]/.test(v))v='"'+v.replace(/"/g,'""')+'"';
return v}

$("csv").onclick=()=>{
const rows=S.entries.slice().sort(byDate);
const head=["Date","Amount","Withdrawn"].concat(S.members);
const lines=[head.map(csvCell).join(",")];
rows.forEach(e=>{
const sh=split(e.amount,e.present);
const line=[e.date,(e.amount/100).toFixed(2),Object.keys(e.taken||{}).length+"/"+e.present.length];
S.members.forEach(m=>{line.push(e.present.includes(m)?(sh[m]/100).toFixed(2):"absent")});
lines.push(line.map(csvCell).join(","))});
const tot=["Total earned",(rows.reduce((a,e)=>a+e.amount,0)/100).toFixed(2),""];
S.members.forEach(m=>tot.push((earned(m)/100).toFixed(2)));
lines.push(tot.map(csvCell).join(","));
const wd=["Withdrawn","",""];
S.members.forEach(m=>wd.push((withdrawn(m)/100).toFixed(2)));
lines.push(wd.map(csvCell).join(","));
const ad=["Effort / Deductions","",""];
S.members.forEach(m=>ad.push((adj(m)/100).toFixed(2)));
lines.push(ad.map(csvCell).join(","));
const nt=["Remaining","",""];
S.members.forEach(m=>nt.push((bal(m)/100).toFixed(2)));
lines.push(nt.map(csvCell).join(","));
const b=new Blob(["\uFEFF"+lines.join("\n")],{type:"text/csv;charset=utf-8"});
const a=document.createElement("a");
a.href=URL.createObjectURL(b);
a.download="caroling-records.csv";
a.click()};

$("print").onclick=()=>window.print();
