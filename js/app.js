import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, getDocs, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
// Firebase account authentication and cloud member profiles.
// Courses, prices, lessons, videos, enrollments and payment history remain local demo data.
const firebaseConfig = {
  apiKey: "AIzaSyBK_Ik1UwIo4AiH9SCWL3zJIZR5kGCdmwg",
  authDomain: "cosmic-reiki.firebaseapp.com",
  projectId: "cosmic-reiki",
  storageBucket: "cosmic-reiki.firebasestorage.app",
  messagingSenderId: "689345252597",
  appId: "1:689345252597:web:c6aa0ffa6983fd7037c9bc"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let COURSES = [
  {id:"level1",name:"Level 1 – Reiki",desc:"Introduction to Reiki and foundational learning.",symbol:"✧"},
  {id:"level2",name:"Level 2 – Reiki",desc:"Further techniques and practitioner development.",symbol:"☼"},
  {id:"level3",name:"Level 3 – Reiki",desc:"Advanced Reiki learning and practice.",symbol:"◇"},
  {id:"master",name:"Reiki Master",desc:"Master-level learning and responsibilities.",symbol:"✺"},
  {id:"grandmaster",name:"Reiki Grandmaster",desc:"Advanced master-level programme.",symbol:"✧"}
];
const DEFAULT_PRICES = {level1:0,level2:0,level3:0,master:0,grandmaster:0};
const $ = s => document.querySelector(s);
const store = {
  get(k,d){try{const v=localStorage.getItem("cr_"+k);return v===null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem("cr_"+k,JSON.stringify(v));return true}catch(e){console.error(e);toast("Browser storage is full. This item could not be saved.");return false}}
};
let selectedCourse="level1", currentUser=null, currentProfile=null, brandTaps=0;

function toast(message){const el=$("#toast");if(!el)return;el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2800)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function userKey(){return currentUser?.uid||"guest"}
function prices(){
  return Object.fromEntries(
    COURSES.map(c => [c.id, Number(c.price) || 0])
  );
}
async function loadCourses(){
  try {
    const snap = await getDocs(collection(db, "courses"));

    const cloudCourses = snap.docs.map(d => {
      const x = d.data();
      return {
        id: String(x.id || d.id),
        name: String(x.name || d.id),
        desc: String(x.desc || ""),
        symbol: String(x.symbol || "✧"),
        price: Number(x.price) || 0,
        active: x.active !== false,
        order: Number(x.order) || 999
      };
    });

    const activeCourses = cloudCourses
      .filter(c => c.active)
      .sort((a, b) => a.order - b.order);

    if (activeCourses.length > 0) {
      COURSES = activeCourses;
    }

    renderCourses();

  } catch (error) {
    console.error("Course loading error:", error);
    toast("Could not load courses from Firestore.");
    renderCourses();
  }
}
async function isAdminUser(){
  if (!currentUser) return false;

  try {
    const snap = await getDoc(
      doc(db, "admins", currentUser.uid)
    );

    if (!snap.exists()) return false;

    const data = snap.data();

    return data.uid === currentUser.uid
      && data.role === "admin"
      && data.active === true;

  } catch (error) {
    console.error("Admin verification error:", error);
    return false;
  }
}
function todayKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function formatDate(k){return k?new Date(k+"T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"}):""}
function closeDrawer(){$("#drawer")?.classList.add("hidden");$("#scrim")?.classList.add("hidden")}
function go(view){document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));$("#"+view+"View")?.classList.add("active");closeDrawer();if(view==="learn")renderCourses();if(view==="profile")renderProfile();if(view==="enrollments")renderEnrollments();if(view==="payments")renderPayments();if(view==="admin")renderAdmin();window.scrollTo(0,0)}
function setAccountButton(){const b=$("#accountBtn");if(b)b.textContent=currentUser?"My account":"Sign in"}
function renderCourses(){const el=$("#courseList");if(!el)return;const p=prices();el.innerHTML=COURSES.map(c=>`<article class="course-card"><div class="course-symbol">${c.symbol}</div><div class="course-info"><h3>${esc(c.name)}</h3><p>${esc(c.desc)}<br>Fee: ${Number(p[c.id])>0?"₹"+Number(p[c.id]).toLocaleString("en-IN"):"To be announced"}</p></div><button type="button" data-course="${c.id}">View</button></article>`).join("");el.querySelectorAll("[data-course]").forEach(b=>b.onclick=()=>showCourse(b.dataset.course))}
function showCourse(id){const c=COURSES.find(x=>x.id===id);if(!c)return;selectedCourse=id;const fee=Number(prices()[id]||0);$("#courseTitle").textContent=c.name;$("#courseDescription").textContent=c.desc;$("#coursePrice").textContent=fee>0?"₹"+fee.toLocaleString("en-IN"):"Fee not announced";const paid=store.get("enrollments",[]).some(x=>x.user===userKey()&&x.course===id&&x.status==="paid");$("#enrollBtn").textContent=paid?"Open course lessons":"Continue to payment";renderLessons(id);go("course")}
function renderLessons(id){const el=$("#lessonList");if(!el)return;const paid=store.get("enrollments",[]).some(x=>x.user===userKey()&&x.course===id&&x.status==="paid");const rows=store.get("lessons",[]).filter(x=>x.course===id);el.innerHTML=!paid?"<p class='small-note'>Enroll and complete payment to access this level's learning materials.</p>":rows.length?rows.map(x=>`<div class="admin-item"><b>${esc(x.title)}</b><p>${esc(x.description)}</p>${x.videoName?`<small>Video: ${esc(x.videoName)}</small>`:""}</div>`).join(""):"<p class='small-note'>Your enrollment is active. Lessons will appear here when published.</p>"}
function goPayment(){const amount=Number(prices()[selectedCourse]||0);if(amount<=0){toast("The admin has not set a course fee yet.");return}$("#paymentCourseName").textContent=COURSES.find(c=>c.id===selectedCourse)?.name||"Reiki course";$("#paymentAmount").textContent="₹"+amount.toLocaleString("en-IN");go("payment")}
function renderProfile(){const el=$("#profileDetails"),out=$("#signOutBtn");if(!el)return;if(!currentUser){el.innerHTML="<p class='small-note'>You are browsing as a guest. Sign in or register to create a profile.</p>";out?.classList.add("hidden");return}const p=currentProfile||{};el.innerHTML=`<p><b>${esc(p.name||currentUser.displayName||"Member")}</b></p><p>${esc(currentUser.email||"")}</p><p>${esc(p.mobile||"")}</p><p>${esc(p.place||"")}</p>`;out?.classList.remove("hidden")}
function renderEnrollments(){const el=$("#myEnrollments");if(!el)return;if(!currentUser){el.innerHTML="<p class='small-note'>Sign in to view your course enrollments.</p>";return}const a=store.get("enrollments",[]).filter(x=>x.user===userKey());el.innerHTML=a.length?a.map(x=>`<div class="admin-item"><b>${esc(COURSES.find(c=>c.id===x.course)?.name||x.course)}</b><p>Status: ${esc(x.status)}</p></div>`).join(""):"<p class='small-note'>No enrollments found. Course purchases will appear here after verified payment.</p>"}
function renderPayments(){const el=$("#paymentHistory");if(!el)return;if(!currentUser){el.innerHTML="<p class='small-note'>Sign in to view payment records.</p>";return}const a=store.get("payments",[]).filter(x=>x.user===userKey());el.innerHTML=a.length?a.map(x=>`<div class="admin-item"><b>${esc(x.courseName)}</b><p>₹${Number(x.amount||0)} · ${esc(x.method)} · ${esc(x.status)}</p></div>`).join(""):"<p class='small-note'>No payment records found.</p>"}
function renderAdmin(){const p=prices();$("#priceInputs").innerHTML=COURSES.map(c=>`<label>${esc(c.name)}<input type="number" min="0" step="1" name="${c.id}" value="${Number(p[c.id]||0)}" placeholder="Enter fee in INR"></label>`).join("");$("#lessonCourse").innerHTML=COURSES.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");const v=store.get("videos",[]).slice().sort((a,b)=>a.date.localeCompare(b.date));$("#scheduledVideos").innerHTML="<h3>Scheduled videos</h3>"+(v.length?v.map(x=>`<div class="admin-item"><b>${esc(x.title)}</b><p>${formatDate(x.date)} · ${esc(x.fileName)}</p></div>`).join(""):"<p class='small-note'>No videos scheduled on this device.</p>");$("#adminLessons").innerHTML=store.get("lessons",[]).map(x=>`<div class="admin-item"><b>${esc(x.title)}</b><p>${esc(x.course)} · ${esc(x.description)}</p></div>`).join("")}
function getTodaysVideo(){return store.get("videos",[]).find(v=>v.date===todayKey())}
function updateHome(){const label=$("#todayLabel");if(label)label.textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});const status=$("#dailyStatus");if(status)status.textContent=getTodaysVideo()?"Today's session is ready.":"Today's session will appear here when scheduled."}
function playToday(){const v=getTodaysVideo();if(!v){toast("No Reiki video has been scheduled for today yet.");return}if(!v.dataUrl){toast("This video is not available on this device. Upload it again.");return}$("#videoTitle").textContent=v.title;$("#dailyVideo").src=v.dataUrl;$("#videoCaption").textContent="Scheduled for "+formatDate(v.date);go("video");$("#dailyVideo").play().catch(()=>{})}
function setAuthMode(mode){document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.auth===mode));$("#registerForm")?.classList.toggle("hidden",mode!=="register");$("#signinForm")?.classList.toggle("hidden",mode!=="signin")}
function ageFromDob(value){if(!value)return "";const d=new Date(value+"T00:00:00");if(Number.isNaN(d.getTime()))return "";const n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return a>=0?String(a):""}
function authError(e){const m={"auth/email-already-in-use":"An account already exists with this email. Please sign in.","auth/invalid-email":"Please enter a valid email address.","auth/weak-password":"Use a stronger password with at least 8 characters.","auth/invalid-credential":"Email or password is incorrect.","auth/user-not-found":"No account was found with this email.","auth/wrong-password":"Email or password is incorrect.","auth/too-many-requests":"Too many attempts. Please wait and try again.","auth/network-request-failed":"Network error. Check your internet connection.","auth/unauthorized-domain":"This website domain is not authorized in Firebase Authentication."};return m[e?.code]||e?.message||"Something went wrong. Please try again."}

async function register(event){event.preventDefault();const form=event.currentTarget,btn=form.querySelector('[type="submit"]'),f=new FormData(form);const name=String(f.get("name")||"").trim(),email=String(f.get("email")||"").trim().toLowerCase(),password=String(f.get("password")||""),dob=String(f.get("dob")||""),age=ageFromDob(dob),mobile=String(f.get("mobile")||"").trim(),place=String(f.get("place")||"").trim();if(!age){toast("Please enter a valid date of birth.");return}btn.disabled=true;btn.textContent="Creating account...";try{const cred=await createUserWithEmailAndPassword(auth,email,password);await updateProfile(cred.user,{displayName:name});const profile={uid:cred.user.uid,name,email,dob,age:Number(age),mobile,place,createdAt:serverTimestamp()};await setDoc(doc(db,"users",cred.user.uid),profile);currentProfile={uid:cred.user.uid,name,email,dob,age:Number(age),mobile,place};form.reset();toast("Your account has been created successfully.");go("home")}catch(e){console.error("Registration error",e);toast(authError(e))}finally{btn.disabled=false;btn.textContent="Create account"}}
async function login(event){event.preventDefault();const form=event.currentTarget,btn=form.querySelector('[type="submit"]'),f=new FormData(form),email=String(f.get("identity")||"").trim().toLowerCase(),password=String(f.get("password")||"");btn.disabled=true;btn.textContent="Signing in...";try{await signInWithEmailAndPassword(auth,email,password);form.reset();toast("Signed in successfully.");go("home")}catch(e){console.error("Sign-in error",e);toast(authError(e))}finally{btn.disabled=false;btn.textContent="Sign in"}}
async function loadProfile(user){try{const snap=await getDoc(doc(db,"users",user.uid));currentProfile=snap.exists()?snap.data():{name:user.displayName||"Member",email:user.email||""}}catch(e){console.error("Profile read error",e);currentProfile={name:user.displayName||"Member",email:user.email||""};toast("Signed in, but profile data could not be loaded. Check Firestore rules.")}}

function bindEvents(){
  $("#menuBtn")?.addEventListener("click",()=>{$("#drawer").classList.remove("hidden");$("#scrim").classList.remove("hidden")});$("#closeMenu")?.addEventListener("click",closeDrawer);$("#scrim")?.addEventListener("click",closeDrawer);
  document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
  $("#accountBtn")?.addEventListener("click",()=>{if(currentUser)go("profile");else{go("auth");setAuthMode("signin")}});
  $("#playTodayBtn")?.addEventListener("click",playToday);
  $("#enrollBtn")?.addEventListener("click",()=>{const paid=store.get("enrollments",[]).some(x=>x.user===userKey()&&x.course===selectedCourse&&x.status==="paid");if(paid)renderLessons(selectedCourse);else goPayment()});
  document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>setAuthMode(t.dataset.auth)));
  $("#registerForm")?.addEventListener("change",e=>{if(e.target.name==="dob")$("#ageField").value=ageFromDob(e.target.value)});
  $("#registerForm")?.addEventListener("submit",register);$("#signinForm")?.addEventListener("submit",login);
  $("#signOutBtn")?.addEventListener("click",async()=>{try{await signOut(auth);currentProfile=null;toast("You have been signed out.");go("home")}catch(e){toast(authError(e))}});
  $("#payNowBtn")?.addEventListener("click",()=>toast("Payment gateway is not connected. No money has been collected."));
  $("#videoForm")?.addEventListener("submit",e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form),file=f.get("video");if(!(file instanceof File)||!file.size){toast("Please choose a video file.");return}if(file.size>3*1024*1024){toast("For this prototype, choose a video smaller than 3 MB.");return}const reader=new FileReader();reader.onload=()=>{const videos=store.get("videos",[]).filter(v=>v.date!==f.get("date"));videos.push({title:String(f.get("title")||"").trim(),date:String(f.get("date")||""),fileName:file.name,dataUrl:reader.result});if(store.set("videos",videos)){form.reset();renderAdmin();updateHome();toast("Video scheduled on this device.")}};reader.onerror=()=>toast("Could not read that video file.");reader.readAsDataURL(file)});
  $("#priceForm")?.addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget),p={};COURSES.forEach(c=>p[c.id]=Math.max(0,Number(f.get(c.id)||0)));if(store.set("prices",p)){renderAdmin();renderCourses();toast("Demo course fees saved on this device.")}});
  $("#lessonForm")?.addEventListener("submit",e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form),lessons=store.get("lessons",[]);const file=f.get("video");lessons.push({course:String(f.get("course")||""),title:String(f.get("title")||"").trim(),description:String(f.get("description")||"").trim(),videoName:file instanceof File?file.name:""});if(store.set("lessons",lessons)){form.reset();renderAdmin();toast("Lesson details saved on this device.")}});
  document.querySelectorAll(".back-btn").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view||"home")));
  document.querySelector(".brand")?.addEventListener("click",async e=>{
  e.preventDefault();
  brandTaps++;

  if(brandTaps>=5){
    brandTaps=0;

    if(!currentUser){
      toast("Please sign in first.");
      go("auth");
      setAuthMode("signin");
      return;
    }

    if(await isAdminUser()){
      go("admin");
    }else{
      toast("You are not authorised to access the admin panel.");
      go("home");
    }
  }else{
    go("home");
  }
});
