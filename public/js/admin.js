import {auth,db,call,$,esc,fmt,msg,nav,onAuthStateChanged} from "./app.js";
import {doc,getDoc,setDoc,addDoc,updateDoc,deleteDoc,collection,getDocs,query,orderBy,limit,serverTimestamp,Timestamp} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
nav();
let apps=[],centers=[],regions=[],sendId=crypto.randomUUID();
const rows=async c=>(await getDocs(collection(db,c))).docs.map(d=>({id:d.id,...d.data()}));
const opt=(a,l)=>`<option value="">${l}</option>`+a.map(x=>`<option value="${esc(x.id||x)}">${esc(x.name||x)}</option>`).join("");
onAuthStateChanged(auth,async u=>{
 if(!u)return location.href="login.html";
 if(!(await u.getIdTokenResult(true)).claims.admin){document.body.innerHTML='<p class="err" style="padding:2rem">წვდომა აკრძალულია</p>';return}
 $("#app").hidden=false;load();
});
async function load(){
 [apps,centers,regions]=await Promise.all([rows("applications"),rows("examinationCenters"),rows("regions")]);
 const o=(await getDoc(doc(db,"olympiads","current"))).data()||{},f=$("#olf").elements,d=t=>t?t.toDate().toISOString().slice(0,10):"";
 f.ttl.value=o.title||"";f.description.value=o.description||"";f.eligibility.value=o.eligibility||"";f.rules.value=o.rules||"";f.regOpen.checked=!!o.regOpen;f.regDeadline.value=d(o.regDeadline);f.examDate.value=d(o.examDate);
 stats();
 $("#fr").innerHTML=opt(regions,"ყველა რეგიონი");$("#fc").innerHTML=opt(centers,"ყველა ცენტრი");$("#fs").innerHTML=opt([...new Set(apps.map(a=>a.school))],"ყველა სკოლა");$("#cr").innerHTML=opt(regions,"რეგიონი");
 table();locs();logs();
}
function stats(){
 const cap=centers.reduce((s,c)=>s+c.capacity,0),bk=centers.reduce((s,c)=>s+c.booked,0);
 $("#stats").innerHTML=[["რეგისტრირებული",apps.length],["დაკავებული ადგილი",bk],["თავისუფალი ადგილი",cap-bk]].map(([l,v])=>`<div class="card"><small>${l}</small><b>${v}</b></div>`).join("");
 $("#bars").innerHTML=centers.map(c=>`<div>${esc(c.name)} (${c.booked}/${c.capacity})<div class="bar"><i style="width:${c.capacity?c.booked/c.capacity*100:0}%"></i></div></div>`).join("")+"<h3>რეგიონების მიხედვით</h3>"+regions.map(r=>`<div>${esc(r.name)}: ${apps.filter(a=>a.regionId==r.id).length}</div>`).join("");
}
function view(){
 const q=$("#q").value.toLowerCase(),r=$("#fr").value,c=$("#fc").value,s=$("#fs").value,k=$("#sort").value;
 const l=apps.filter(a=>(!r||a.regionId==r)&&(!c||a.centerId==c)&&(!s||a.school==s)&&`${a.firstName} ${a.lastName} ${a.email}`.toLowerCase().includes(q));
 l.sort(k=="date"?(a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0):(a,b)=>String(a[k]).localeCompare(b[k],"ka"));return l;
}
const H=[["firstName","სახელი"],["lastName","გვარი"],["email","ელფოსტა"],["phone","ტელეფონი"],["school","სკოლა"],["grade","კლასი"],["regionName","რეგიონი"],["centerName","ცენტრი"],["createdAt","თარიღი"],["status","სტატუსი"]];
function table(){
 const l=view();
 $("#tb").innerHTML="<tr>"+H.map(h=>`<th>${h[1]}</th>`).join("")+"</tr>"+l.map((a,i)=>`<tr data-i="${i}">`+H.map(h=>`<td>${esc(h[0]=="createdAt"?fmt(a.createdAt):a[h[0]])}</td>`).join("")+"</tr>").join("");
 $("#tb").onclick=e=>{const t=e.target.closest("tr[data-i]");if(!t)return;const a=l[t.dataset.i];$("#dt").textContent=H.map(h=>h[1]+": "+(h[0]=="createdAt"?fmt(a.createdAt):a[h[0]])).join("\n")+"\nქალაქი: "+a.city;$("#dlg").showModal()};
}
["#q","#fr","#fc","#fs","#sort"].forEach(s=>$(s).addEventListener("input",table));
$("#csv").onclick=()=>{
 const q=s=>{s=String(s??"");if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const t=[H.map(h=>q(h[1])).join(",")].concat(view().map(a=>H.map(h=>q(h[0]=="createdAt"?fmt(a.createdAt):a[h[0]])).join(","))).join("\n");
 const l=document.createElement("a");l.href=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"}));l.download="participants.csv";l.click();
};
$("#olf").onsubmit=async e=>{e.preventDefault();const f=e.target.elements,d=v=>v?Timestamp.fromDate(new Date(v+"T23:59:59")):null;
 try{await setDoc(doc(db,"olympiads","current"),{title:f.ttl.value.trim(),description:f.description.value.trim(),eligibility:f.eligibility.value.trim(),rules:f.rules.value.trim(),regOpen:f.regOpen.checked,regDeadline:d(f.regDeadline.value),examDate:d(f.examDate.value)});msg("შენახულია",1)}catch{msg("შენახვა ვერ მოხერხდა")}};
$("#anf").onsubmit=async e=>{e.preventDefault();try{await addDoc(collection(db,"announcements"),{text:e.target.text.value.trim(),createdAt:serverTimestamp()});e.target.reset();msg("გამოქვეყნდა",1)}catch{msg("შეცდომა")}};
$("#rf").onsubmit=async e=>{e.preventDefault();await addDoc(collection(db,"regions"),{name:e.target.name.value.trim()});e.target.reset();load()};
$("#cf").onsubmit=async e=>{e.preventDefault();const f=e.target.elements,cap=parseInt(f.capacity.value,10);if(!(cap>=1))return msg("ტევადობა არასწორია");
 await addDoc(collection(db,"examinationCenters"),{regionId:f.regionId.value,name:f.name.value.trim(),address:f.address.value.trim(),capacity:cap,examAt:Timestamp.fromDate(new Date(f.examAt.value)),active:true,booked:0});e.target.reset();load()};
function locs(){
 $("#rl").innerHTML=regions.map(r=>`<span class="card" style="display:inline-block;padding:.3rem .7rem">${esc(r.name)} <a href="#" data-a="rn" data-id="${r.id}">✎</a></span> `).join("");
 $("#cl").innerHTML="<tr><th>ცენტრი</th><th>რეგიონი</th><th>ადგილები</th><th>აქტიური</th><th></th></tr>"+centers.map(c=>`<tr><td>${esc(c.name)}<br><small>${esc(c.address)} · ${fmt(c.examAt)}</small></td><td>${esc(regions.find(r=>r.id==c.regionId)?.name)}</td><td>${c.booked}/${c.capacity}</td><td>${c.active?"დიახ":"არა"}</td>
 <td><button class="sec" data-a="tg" data-id="${c.id}">ჩართ/გამორთ</button> <button class="sec" data-a="cp" data-id="${c.id}">ტევადობა</button> <button class="sec" data-a="dl" data-id="${c.id}">წაშლა</button></td></tr>`).join("");
}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-a]");if(!b)return;e.preventDefault();const id=b.dataset.id,c=centers.find(x=>x.id==id);
 try{if(b.dataset.a=="rn"){const n=prompt("ახალი სახელი",regions.find(r=>r.id==id).name);if(n)await updateDoc(doc(db,"regions",id),{name:n.trim()})}
 if(b.dataset.a=="tg")await updateDoc(doc(db,"examinationCenters",id),{active:!c.active});
 if(b.dataset.a=="cp"){const n=parseInt(prompt("ახალი ტევადობა",c.capacity),10);if(n>=c.booked&&n>=1)await updateDoc(doc(db,"examinationCenters",id),{capacity:n});else return msg("ტევადობა ვერ იქნება დაკავებულ ადგილებზე ნაკლები")}
 if(b.dataset.a=="dl"){if(c.booked>0)return msg("ცენტრს მონაწილეები ჰყავს — გამორთეთ");if(confirm("წაშლა?"))await deleteDoc(doc(db,"examinationCenters",id))}
 load()}catch{msg("ოპერაცია ვერ შესრულდა")}});
$("#au").onchange=()=>{const a=$("#au").value;$("#tg").hidden=a=="all";if(a=="region")$("#tg").innerHTML=opt(regions,"აირჩიეთ");if(a=="center")$("#tg").innerHTML=opt(centers,"აირჩიეთ")};
const fill=(t,p)=>t.replace(/{{name}}/g,p.firstName+" "+p.lastName).replace(/{{examDate}}/g,fmt(p.examAt)).replace(/{{center}}/g,p.centerName);
$("#pvb").onclick=()=>{const p=apps[0]||{firstName:"სახელი",lastName:"გვარი",centerName:"ცენტრი"};$("#pv").textContent=fill($("#sj").value,p)+"\n\n"+fill($("#bd").value,p)};
$("#snd").onclick=async()=>{const a=$("#au").value,t=$("#tg").value;if(!$("#sj").value.trim()||!$("#bd").value.trim())return msg("შეავსეთ თემა და ტექსტი");if(a!="all"&&!t)return msg("აირჩიეთ მიმღებთა ჯგუფი");
 if(!confirm("გაიგზავნოს წერილი?"))return;$("#snd").disabled=true;
 try{const r=await call("sendBulkEmail")({audience:a,targetId:t,subject:$("#sj").value,body:$("#bd").value,sendId});msg(`გაიგზავნა: ${r.data.sent}, ვერ გაიგზავნა: ${r.data.failed}`,1);sendId=crypto.randomUUID();logs()}catch(e){msg(e.message)}$("#snd").disabled=false};
async function logs(){const l=(await getDocs(query(collection(db,"emailLogs"),orderBy("createdAt","desc"),limit(20)))).docs.map(d=>d.data());
 $("#lg").innerHTML="<tr><th>თარიღი</th><th>თემა</th><th>სტატუსი</th><th>გაიგზავნა</th><th>შეცდომა</th></tr>"+l.map(x=>`<tr><td>${fmt(x.createdAt)}</td><td>${esc(x.subject)}</td><td>${esc(x.status)}</td><td>${x.sent??""}</td><td>${x.failed??""}</td></tr>`).join("")}
