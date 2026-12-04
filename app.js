const COURSES = [
  {id:"level1",name:"Level 1 – Reiki",desc:"Introduction to Reiki and foundational learning.",symbol:"✧"},
  {id:"level2",name:"Level 2 – Reiki",desc:"Further techniques and practitioner development.",symbol:"☼"},
  {id:"level3",name:"Level 3 – Reiki",desc:"Advanced Reiki learning and practice.",symbol:"◇"},
  {id:"master",name:"Reiki Master",desc:"Master-level learning and responsibilities.",symbol:"✺"},
  {id:"grandmaster",name:"Reiki Grandmaster",desc:"Advanced master-level programme.",symbol:"✧"}
];
const DEFAULT_PRICES = {level1:0,level2:0,level3:0,master:0,grandmaster:0};
const $ = s => document.querySelector(s);
const store = {
  get(k,d){try{return JSON.parse(localStorage.getItem("cr_"+k)) ?? d}catch{return d}},
  set(k,v){localStorage.setItem("cr_"+k,JSON.stringify(v))}
};
let selectedCourse = "level1";
let currentUser = store.get("user",null);
let pendingVideoUrls = [];

function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function go(view){document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));const target=$("#"+view+"View");if(target)target.classList.add("active");closeDrawer();if(view==="learn")renderCourses();if(view==="profile")renderProfile();if(view==="enrollments")renderEnrollments();if(view==="payments")renderPayments();if(view==="admin")renderAdmin();window.scrollTo(0,0)}
function openDrawer(){$("#drawer").classList.remove("hidden");$("#scrim").classList.remove("hidden")}
function closeDrawer(){$("#drawer").classList.add("hidden");$("#scrim").classList.add("hidden")}
function setAccountButton(){$("#accountBtn").textContent=currentUser? "My account":"Sign in"}
function todayKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function formatDate(key){return new Date(key+"T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"})}
function prices(){return store.get("prices",DEFAULT_PRICES)}
function renderCourses(){
 const p=prices();$("#courseList").innerHTML=COURSES.map(c=>`<article class="course-card"><div class="course-symbol">${c.symbol}</div><div class="course-info"><h3>${c.name}</h3><p>${c.desc}<br>Fee: ${Number(p[c.id]||0)>0?"₹"+Number(p[c.id]).toLocaleString("en-IN"):"To be announced"}</p></div><button data-course="${c.id}">View</button></article>`).join("");
 document.querySelectorAll("[data-course]").forEach(b=>b.onclick=()=>showCourse(b.dataset.course));
}
function showCourse(id){selectedCourse=id;const c=COURSES.find(x=>x.id===id);const p=prices();$("#courseTitle").textContent=c.name;$("#courseDescription").textContent=c.desc;$("#coursePrice").textContent=Number(p[id]||0)>0?"₹"+Number(p[id]).toLocaleString("en-IN"):"Fee not announced";const enrolled=store.get("enrollments",[]).some(x=>x.user===userKey()&&x.course===id&&x.status==="paid");$("#enrollBtn").textContent=enrolled?"Open course lessons":"Continue to payment";renderLessons(id);go("course")}
function renderLessons(id){const list=store.get("lessons",[]).filter(x=>x.course===id);const enrolled=store.get("enrollments",[]).some(x=>x.user===userKey()&&x.course===id&&x.status==="paid");$("#lessonList").innerHTML=enrolled?(list.length?list.map(x=>`<div class="admin-item"><b>${escapeHtml(x.title)}</b><p>${escapeHtml(x.description)}</p>${x.videoName?`<small>Video: ${escapeHtml(x.videoName)}</small>`:""}</div>`).join(""):"<p class='small-note'>Your enrollment is active. Lessons will appear here when published.</p>"):"<p class='small-note'>Enroll and complete payment to access this level's learning materials.</p>"}
function userKey(){return currentUser?.mobile||currentUser?.identity||"guest"}
function goPayment(){const p=prices();const amount=Number(p[selectedCourse]||0);if(amount<=0){toast("The admin has not set a course fee yet.");return}$("#paymentCourseName").textContent=COURSES.find(c=>c.id===selectedCourse).name;$("#paymentAmount").textContent="₹"+amount.toLocaleString("en-IN");go("payment")}
function renderProfile(){if(!currentUser){$("#profileDetails").innerHTML="<p class='small-note'>You are browsing as a guest. Sign in or register to create a profile.</p>";$("#signOutBtn").classList.add("hidden");return}$("#profileDetails").innerHTML=`<p><b>${escapeHtml(currentUser.name||"Member")}</b></p><p>${escapeHtml(currentUser.mobile||currentUser.identity||"")}</p><p>${escapeHtml(currentUser.place||"")}</p>`;$("#signOutBtn").classList.remove("hidden")}
function renderEnrollments(){const arr=store.get("enrollments",[]).filter(x=>x.user===userKey());$("#myEnrollments").innerHTML=arr.length?arr.map(x=>`<div class="admin-item"><b>${escapeHtml(COURSES.find(c=>c.id===x.course)?.name||x.course)}</b><p>Status: ${escapeHtml(x.status)}</p></div>`).join(""):"<p class='small-note'>No enrollments found. Course purchases will appear here after verified payment.</p>"}
function renderPayments(){const arr=store.get("payments",[]).filter(x=>x.user===userKey());$("#paymentHistory").innerHTML=arr.length?arr.map(x=>`<div class="admin-item"><b>${escapeHtml(x.courseName)}</b><p>₹${x.amount} · ${escapeHtml(x.method)} · ${escapeHtml(x.status)}</p></div>`).join(""):"<p class='small-note'>No payment records found.</p>"}
function renderAdmin(){
 const p=prices();$("#priceInputs").innerHTML=COURSES.map(c=>`<label>${c.name}<input type="number" min="0" step="1" name="${c.id}" value="${Number(p[c.id]||0)}" placeholder="Enter fee in INR"></label>`).join("");
 $("#lessonCourse").innerHTML=COURSES.map(c=>`<option value="${c.id}">${c.name}</option>`).join("");
 const videos=store.get("videos",[]);$("#scheduledVideos").innerHTML="<h3>Scheduled videos</h3>"+(videos.length?videos.sort((a,b)=>a.date.localeCompare(b.date)).map(v=>`<div class="admin-item"><b>${escapeHtml(v.title)}</b><p>${formatDate(v.date)} · ${escapeHtml(v.fileName)}</p></div>`).join(""):"<p class='small-note'>No videos scheduled on this device.</p>");
 const lessons=store.get("lessons",[]);$("#adminLessons").innerHTML=lessons.map(l=>`<div class="admin-item"><b>${escapeHtml(l.title)}</b><p>${escapeHtml(l.course)} · ${escapeHtml(l.description)}</p></div>`).join("");
}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function getTodaysVideo(){return store.get("videos",[]).find(v=>v.date===todayKey())}
function playToday(){const v=getTodaysVideo();if(!v){toast("No Reiki video has been scheduled for today yet.");return}if(!v.dataUrl){toast("This video is not available on this device. Upload it again.");return}$("#videoTitle").textContent=v.title;$("#dailyVideo").src=v.dataUrl;$("#videoCaption").textContent="Scheduled for "+formatDate(v.date);go("video");$("#dailyVideo").play().catch(()=>{})}
function updateHome(){const now=new Date();$("#todayLabel").textContent=now.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});const v=getTodaysVideo();$("#dailyStatus").textContent=v? "Today's session is ready.":"Today's session will appear here when scheduled."}
function setAuthMode(mode){document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.auth===mode));$("#registerForm").classList.toggle("hidden",mode!=="register");$("#signinForm").classList.toggle("hidden",mode!=="signin")}
$("#menuBtn").onclick=openDrawer;$("#closeMenu").onclick=closeDrawer;$("#scrim").onclick=closeDrawer;
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view+"".replace("View",""))));
document.querySelectorAll(".nav-link").forEach(b=>b.onclick=()=>go(b.dataset.view));
$("#accountBtn").onclick=()=>currentUser?go("profile"):go("auth");
$("#playTodayBtn").onclick=playToday;$("#enrollBtn").onclick=()=>{if(store.get("enrollments",[]).some(x=>x.user===userKey()&&x.course===selectedCourse&&x.status==="paid")){renderLessons(selectedCourse);return}goPayment()};
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>setAuthMode(t.dataset.auth));
$("#registerForm").dob.addEventListener("change",e=>{const d=new Date(e.target.value+"T00:00:00");let age=new Date().getFullYear()-d.getFullYear();const m=new Date().getMonth()-d.getMonth();if(m<0||(m===0&&new Date().getDate()<d.getDate()))age--;$("#ageField").value=age>=0?age:""});
$("#registerForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);currentUser={name:f.get("name"),dob:f.get("dob"),age:f.get("age"),mobile:f.get("mobile"),place:f.get("place")};store.set("user",currentUser);setAccountButton();toast("Demo profile created on this device.");go("home")};
$("#signinForm").onsubmit=e=>{e.preventDefault();toast("Live sign-in requires Firebase Authentication. Demo sign-in is not enabled.");};
$("#signOutBtn").onclick=()=>{currentUser=null;store.set("user",null);setAccountButton();go("home");toast("Signed out.")};
$("#payNowBtn").onclick=()=>{const method=document.querySelector('input[name="paymethod"]:checked').value;toast("Payment gateway is not connected yet. No money has been collected.");};
$("#videoForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),file=f.get("video");const reader=new FileReader();reader.onload=()=>{const videos=store.get("videos",[]).filter(v=>v.date!==f.get("date"));videos.push({title:f.get("title"),date:f.get("date"),fileName:file.name,dataUrl:reader.result});store.set("videos",videos);e.target.reset();renderAdmin();updateHome();toast("Video scheduled on this device.")};reader.readAsDataURL(file)};
$("#priceForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),p={};COURSES.forEach(c=>p[c.id]=Number(f.get(c.id)||0));store.set("prices",p);renderAdmin();renderCourses();toast("Demo course fees saved.")};
$("#lessonForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),file=f.get("video");const lessons=store.get("lessons",[]);lessons.push({course:f.get("course"),title:f.get("title"),description:f.get("description"),videoName:file?.name||""});store.set("lessons",lessons);e.target.reset();renderAdmin();toast("Lesson text saved on this device.")};
document.querySelectorAll(".back-btn").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
setAccountButton();updateHome();renderCourses();

// ADMIN DEMO ACCESS: type "admin" into the app brand 5 times to reveal the local prototype panel.
// This is deliberately NOT secure authentication. Replace with server-verified admin roles before launch.
let brandTaps=0;document.querySelector(".brand").addEventListener("click",e=>{e.preventDefault();brandTaps++;if(brandTaps>=5){brandTaps=0;const pin=prompt("Demo admin PIN (1234):");if(pin==="1234"){go("admin")}else toast("Incorrect demo PIN.")}else go("home")});
