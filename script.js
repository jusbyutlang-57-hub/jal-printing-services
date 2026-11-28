var FB_ID = "JALPrintingServices"; // Facebook page username or ID (used for m.me links)
var EMAIL = "garadon90@gmail.com";
var REVIEWS_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT35APsroBL2D6zoAkVcwBb3vwz2kKI0AbgXi69BiWoe0Et1_ds1Ez2qJMDAmdQ6IJm7xZjTRU41ST_/pub?gid=913573391&single=true&output=csv";
var FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSeDuwS7VRbY7i_gaHWLp3GT9NlKUASBOoQDwS8P4TMcY9PUsQ/formResponse";
/* ======================= */

var MSG = "https://m.me/" + FB_ID;
["msgr","msgr3","msgr4","msgr5"].forEach(function(i){
  var el=document.getElementById(i); if(el)el.href=MSG;
});

var pages=["home","services","about","visit","reviews","quote"];
function toTop(){window.scrollTo({top:0,left:0,behavior:"instant"})}
function route(){
  var active=document.querySelector('nav a[aria-current="page"]');
  if(active&&active.scrollIntoView){
  active.scrollIntoView({inline:"center",block:"nearest",behavior:"auto"});
  }
  var h=(location.hash||"#home").slice(1); if(pages.indexOf(h)<0)h="home";
  pages.forEach(function(p){var el=document.getElementById(p); if(el)el.classList.toggle("on",p===h)});
  document.querySelectorAll("nav a").forEach(function(a){
    if(a.dataset.p===h)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
  toTop();
  requestAnimationFrame(toTop);
}
if("scrollRestoration" in history)history.scrollRestoration="manual";
window.addEventListener("hashchange",route);
window.addEventListener("load",route);
route();

function v(id){return document.getElementById(id).value.trim()}

/* (Old Quote form code removed: that page no longer exists in index.html) */

/* ---------- FEEDBACK FORM (sends to Google Form) ---------- */
var rt="";
function showReviewResult(sent){
  document.getElementById("rtitle").textContent=sent?"Thank You for Your Feedback!":"We Could Not Send It Automatically";
  document.getElementById("rtext").textContent=sent
    ?"We received your review. You can also send a copy by Messenger or email if you like."
    :"Please send it to us on Messenger or by email using the buttons below. Your review is copied, so you can paste it.";
  var box=document.getElementById("rok");box.classList.remove("hidden");box.classList.add("show");box.focus();
}

var rfForm=document.getElementById("rf");
if(rfForm)rfForm.addEventListener("submit",function(e){
  e.preventDefault();
  var form=this;
  var rate=document.querySelector('input[name="rate"]:checked');
  var ok=true;
  document.getElementById("er").textContent=rate?"":(ok=false,"Choose a star rating.");
  document.getElementById("ec").textContent=v("rc")?"":(ok=false,"Write a short comment.");
  if(!ok)return;

  rt="REVIEW - JAL Printing Services\n"+
   "Name: "+(v("rn")||"Anonymous")+"\nService: "+v("rs")+
   "\nRating: "+rate.value+" / 5\nComment: "+v("rc")+
   "\nOK to show on website: "+(document.getElementById("rp").checked?"Yes":"No");
  document.getElementById("rsum").textContent=rt;
  document.getElementById("rmail").href="mailto:"+EMAIL+"?subject="+encodeURIComponent("Customer review")+"&body="+encodeURIComponent(rt);
  try{navigator.clipboard.writeText(rt)}catch(err){}

  var data=new URLSearchParams();
  data.append("entry.1432666575",v("rn"));
  var svc=v("rs");
  if(svc==="Other"){
    data.append("entry.1534820048","__other_option__");
    data.append("entry.1534820048.other_option_response","Other");
  }else{
    data.append("entry.1534820048",svc);
  }
  data.append("entry.688939052",rate.value);
  data.append("entry.142515444",v("rc"));

  var btn=form.querySelector('button[type="submit"]');
  btn.disabled=true;btn.textContent="Sending...";
  fetch(FORM_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:data})
    .then(function(){showReviewResult(true);form.reset()})
    .catch(function(){showReviewResult(false)})
    .then(function(){btn.disabled=false;btn.textContent="Send my Feedback"});
});

/* ---------- LIVE REVIEWS FROM GOOGLE SHEET ---------- */
function parseCSV(t){
  var rows=[],row=[],f="",q=false;
  for(var i=0;i<t.length;i++){
    var c=t[i];
    if(q){
      if(c==='"'){ if(t[i+1]==='"'){f+='"';i++;} else q=false; }
      else f+=c;
    }else if(c==='"')q=true;
    else if(c===","){row.push(f);f="";}
    else if(c==="\n"||c==="\r"){
      if(c==="\r"&&t[i+1]==="\n")i++;
      row.push(f);f="";rows.push(row);row=[];
    }else f+=c;
  }
  if(f||row.length){row.push(f);rows.push(row);}
  return rows;
}

var NO_REVIEWS_HTML='<p class="text-sm text-slate-600 bg-slate-50 p-5 rounded-xl border border-slate-300">No reviews yet. Be the first to share your experience.</p>';

function loadReviews(){
  var list=document.getElementById("reviewList");
  if(!list||REVIEWS_CSV.indexOf("PASTE_")===0||REVIEWS_CSV.indexOf("/edit")>-1)return;
  fetch(REVIEWS_CSV+(REVIEWS_CSV.indexOf("?")>-1?"&":"?")+"t="+Date.now())
    .then(function(r){return r.text()})
    .then(function(txt){
      var rows=parseCSV(txt);
      if(rows.length<2)return;
      var head=rows[0].map(function(h){return h.toLowerCase()});
      function col(k){for(var i=0;i<head.length;i++){if(head[i].indexOf(k)>-1)return i}return -1}
      var iN=col("name"),iS=col("service"),iR=col("rating"),iC=col("comment"),iA=col("approved");
      var shown=0;
      list.innerHTML="";
      rows.slice(1).reverse().forEach(function(r){
        if(iA>-1&&(r[iA]||"").trim().toLowerCase()!=="yes")return;
        if(iC<0||!r[iC]||!r[iC].trim())return;
        var n=Math.max(1,Math.min(5,parseInt(r[iR],10)||5));
        var card=document.createElement("div");
        card.className="bg-slate-50 p-5 rounded-xl border border-slate-300 shadow-sm";
        var st=document.createElement("p");
        st.className="text-amber-500 text-lg tracking-wider mb-1";
        st.textContent="★".repeat(n)+"☆".repeat(5-n);
        st.setAttribute("aria-label",n+" out of 5 stars");
        var cm=document.createElement("p");
        cm.className="text-sm text-slate-700";
        cm.textContent=r[iC].trim();
        var who=document.createElement("p");
        who.className="text-xs font-bold text-navy mt-2";
        who.textContent=((r[iN]||"").trim()||"Anonymous")+(r[iS]&&r[iS].trim()?" · "+r[iS].trim():"");
        card.appendChild(st);card.appendChild(cm);card.appendChild(who);
        list.appendChild(card);shown++;
      });
      if(!shown)list.innerHTML=NO_REVIEWS_HTML;
    })
    .catch(function(err){console.log("Reviews error:",err)});
}
loadReviews();

/* ---------- LIVE OPEN / CLOSED STATUS (Philippine time) ---------- */
function updateHoursStatus(){
  var el=document.getElementById("hoursStatus"); if(!el)return;
  var pill=document.querySelector(".hours");
  var parts=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Manila",weekday:"short",hour:"numeric",minute:"numeric",hourCycle:"h23"}).formatToParts(new Date());
  var wd="",h=0,m=0;
  parts.forEach(function(p){
    if(p.type==="weekday")wd=p.value;
    if(p.type==="hour")h=parseInt(p.value,10);
    if(p.type==="minute")m=parseInt(p.value,10);
  });
  // TEST MODE: add ?t=Mon-14:30 to the address to fake the day and time
  var tt=(location.search.match(/[?&]t=(Sun|Mon|Tue|Wed|Thu|Fri|Sat)-(\d{1,2}):(\d{2})/i)||[]);
  if(tt.length){
    wd=tt[1].charAt(0).toUpperCase()+tt[1].slice(1).toLowerCase();
    h=parseInt(tt[2],10);
    m=parseInt(tt[3],10);
  }
  var days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  var idx=days.indexOf(wd);
  function openH(i){return (i===0||i===6)?9:8}      // Sat-Sun 9 AM, Mon-Fri 8 AM
  function closeH(i){return (i===0||i===6)?18:20}   // Sat-Sun 6 PM, Mon-Fri 8 PM
  function fmt(hr){return (hr>12?hr-12:hr)+":00 "+(hr>=12?"PM":"AM")}
  var mins=h*60+m, isOpen, msg;
  if(mins>=openH(idx)*60&&mins<closeH(idx)*60){
    isOpen=true;  msg="Open Now · Closes at "+fmt(closeH(idx));
  }else if(mins<openH(idx)*60){
    isOpen=false; msg="Closed Right Now · Opens Today at "+fmt(openH(idx));
  }else{
    isOpen=false; msg="Closed Right Now · Opens Tomorrow at "+fmt(openH((idx+1)%7));
  }
  el.className="hours-status "+(isOpen?"is-open":"is-closed");
  el.innerHTML='<span class="sdot"></span>'+msg;
  if(pill)pill.classList.toggle("closed",!isOpen);
}
updateHoursStatus();
setInterval(updateHoursStatus,60000);

/* ---------- NAV: drag / swipe to scroll ---------- */
(function(){
  var nav=document.querySelector("nav"); if(!nav)return;
  var down=false,sx=0,sl=0,moved=false;
  nav.addEventListener("pointerdown",function(e){
    if(e.pointerType==="touch")return;   // native touch scrolling handles phones
    down=true;moved=false;sx=e.clientX;sl=nav.scrollLeft;
  });
  window.addEventListener("pointermove",function(e){
    if(!down)return;
    var dx=e.clientX-sx;
    if(Math.abs(dx)>5)moved=true;
    nav.scrollLeft=sl-dx;
  });
  window.addEventListener("pointerup",function(){down=false});
  nav.addEventListener("click",function(e){
    if(moved){e.preventDefault();moved=false;}   // don't navigate after a drag
  },true);
})();