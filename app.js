(function(){
var KEY="ms2:",D=864e5,DEF="2026-11-23T00:00:00";
var nf=new Intl.NumberFormat("fa-IR");function fa(n){return nf.format(n);}
var jf=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{dateStyle:"long"});
var rtf=new Intl.RelativeTimeFormat("fa",{numeric:"auto"});
function $(i){return document.getElementById(i);}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function dlg(msg,withInput,def){return new Promise(function(res){
 var o=el("div");o.id="dlg";var b=el("div","sh");b.style.borderRadius="28px";b.style.maxWidth="400px";
 var m=el("div",null,msg);m.style.cssText="margin-bottom:12px;white-space:pre-wrap";b.appendChild(m);
 var inp=null;if(withInput){inp=el("input");inp.type="text";inp.value=def||"";b.appendChild(inp);}
 var r=el("div","row"),ok=el("button","btn","تأیید"),no=el("button","btn g","انصراف");r.appendChild(ok);r.appendChild(no);b.appendChild(r);o.appendChild(b);document.body.appendChild(o);
 function done(v){o.remove();res(v);}
 ok.onclick=function(){done(withInput?inp.value:true);};
 no.onclick=function(){done(withInput?null:false);};
 o.onclick=function(e){if(e.target===o)done(withInput?null:false);};
 if(inp){inp.focus();inp.onkeydown=function(e){if(e.key==="Enter")ok.click();};}
});}
function cfm(m){return dlg(m,false);}
function ask(m,d){return dlg(m,true,d);}
function note(t){toast(t);}
function dk(d){var m=d.getMonth()+1,x=d.getDate();return d.getFullYear()+"-"+(m<10?"0":"")+m+"-"+(x<10?"0":"")+x;}
function ago(ts){var s=(ts-Date.now())/1000,a=Math.abs(s);if(a<60)return rtf.format(Math.round(s),"second");if(a<3600)return rtf.format(Math.round(s/60),"minute");if(a<86400)return rtf.format(Math.round(s/3600),"hour");return rtf.format(Math.round(s/86400),"day");}

// ---------- storage backends ----------
var mem={},ls={};
function lget(c){if(!mem[c]){try{mem[c]=JSON.parse(localStorage.getItem(KEY+c)||"{}");}catch(e){mem[c]={};}}return mem[c];}
function larr(c){var o=lget(c);return Object.keys(o).map(function(k){var x=Object.assign({},o[k]);x.id=k;return x;});}
function lfire(c){(ls[c]||[]).forEach(function(f){f(larr(c));});}
var local={
 put:function(c,id,d){lget(c)[id]=d;try{localStorage.setItem(KEY+c,JSON.stringify(mem[c]));}catch(e){}lfire(c);return Promise.resolve();},
 del:function(c,id){delete lget(c)[id];try{localStorage.setItem(KEY+c,JSON.stringify(mem[c]));}catch(e){}lfire(c);return Promise.resolve();},
 sub:function(c,cb){(ls[c]=ls[c]||[]).push(cb);cb(larr(c));return function(){ls[c]=ls[c].filter(function(f){return f!==cb;});};}
};
var B=local,me={id:null,name:""},user=null,dbx=null,unsubs=[],names={},canWrite=true;
function PC(){return B===local?"priv":"data/users/"+me.id;}
var DID="";try{DID=localStorage.getItem(KEY+"did")||"";}catch(e){}
if(!DID){var cs="23456789ABCDEFGHJKMNPQRSTUVWXYZ";DID="D-";for(var q=0;q<6;q++)DID+=cs[Math.floor(Math.random()*cs.length)];try{localStorage.setItem(KEY+"did",DID);}catch(e){}}
function hasAdmins(){return !!(S.cfg&&S.cfg.slots&&S.cfg.slots.length);}
function mySlot(){var p=myProf();return p?p.slot:"";}
function isAdmin(){return !hasAdmins()||S.cfg.slots.indexOf(mySlot())>-1||owner;}
function isMine(c){return me.id?c.uid===me.id:c.did===DID;}

// ---------- state ----------
var S={meta:null,cfg:null,chat:[],seen:[],typing:[],goals:[],dates:[],answers:[],songs:[],prof:[],letters:[],pletters:[],mems:[],moods:[],pings:[]},first={},unread=0,connected=false,profLoaded=false,claiming=false,changing=false;
function toast(t){var e=$("toast");e.textContent=t;e.className="toast on";setTimeout(function(){e.className="toast";},6000);}
function setSync(t,ok){var e=$("sync");e.textContent=t;e.className="sync"+(ok||!connected?"":" on");}
function fail(e){toast("ذخیره نشد"+(e&&e.code?" ("+e.code+")":"")+". دوباره امتحان کن.");}
function wire(){
 unsubs.forEach(function(u){try{u();}catch(e){}});unsubs=[];
 function w(col,key,after){unsubs.push(B.sub(col,function(a,fc){var prev=S[key];S[key]=a;snapErr=false;if(after)after(prev,a,fc);render();}));}
 w("meta","meta_",function(p,a){S.meta=a.filter(function(x){return x.id==="main";})[0]||null;});
 w("letters","letters");w(PC(),"pletters");w("mems","mems");w("moods","moods");
 w("config","cfg_",function(p,a){S.cfg=a.filter(function(x){return x.id==="admin";})[0]||null;});
 w("profiles","prof",function(prev,a,fc){profLoaded=true;if(!fc&&cachedProf&&!a.some(function(x){return x.uid===me.id;})){cachedProf=null;try{localStorage.removeItem(KEY+"prof");}catch(e){}}});
 w("seen","seen");w("typing","typing");w("goals","goals");w("dates","dates");w("answers","answers");w("songs","songs");
 w("chat","chat",function(prev,a){if(!first.c){first.c=1;return;}a.forEach(function(x){if(isMine(x))return;if(!prev.some(function(y){return y.id===x.id;})){if(opts.snd)beep();notify(x);if(!$("s-chat").classList.contains("on"))unread++;}});});
 w("pings","pings",function(prev,a){
  if(!first.p){first.p=1;return;}
  a.forEach(function(x){if(x.uid===me.id)return;var o=prev.filter(function(y){return y.id===x.id;})[0];if(!o||o.ts<x.ts)toast(author(x.uid)+" بهت دلتنگی فرستاد");});
 });
}
function meta(){var m=S.meta||{};return{start:m.start||DEF,talkedAt:m.talkedAt||null,best:m.best||0};}
function saveMeta(o){return B.put("meta","main",o).catch(fail);}

// ---------- counter ----------
function tick(){
 var m=meta(),s=new Date(m.start).getTime(),end=m.talkedAt?new Date(m.talkedAt).getTime():Date.now();
 var d=Math.max(0,end-s),dd=Math.floor(d/D);
 function p2(n){return fa(Math.floor(n/10))+fa(n%10);}
 $("days").textContent=fa(dd);$("td").textContent=p2(dd);$("hh").textContent=p2(Math.floor(d%D/36e5));$("mm").textContent=p2(Math.floor(d%36e5/6e4));$("ss").textContent=p2(Math.floor(d%6e4/1e3));$("tot").textContent="مجموع: "+fa(Math.floor(d/36e5))+" ساعت";
 $("arc").style.width=(d%D)/D*100+"%";
 $("dlab").textContent=m.talkedAt?"روز تا وقتی حرف زدیم":"روز بدون حرف زدن";
 $("since").textContent="از "+jf.format(new Date(m.start));
 $("talked").hidden=!!m.talkedAt;$("restart").hidden=!m.talkedAt||!isAdmin();$("setstart").hidden=false;
 $("best").textContent=fa(Math.max(m.best,m.talkedAt?0:dd));
}
$("talked").onclick=async function(){
 if(!await cfm("ثبت شه که حرف زدید؟"))return;var m=meta(),d=Math.floor((Date.now()-new Date(m.start).getTime())/D);
 saveMeta({start:new Date().toISOString(),talkedAt:null,best:Math.max(m.best,d)});S.pings.slice().forEach(function(p){B.del("pings",p.id).catch(function(){});});
};
$("restart").onclick=function(){var m=meta();saveMeta({start:new Date().toISOString(),talkedAt:null,best:m.best});};
$("setstart").onclick=async function(){
 var m=meta(),v=await ask("زمان شروع (مثل 2026-11-23 یا 2026-11-23T20:30):",m.start.slice(0,16));if(!v)return;
 var t=new Date(v);if(isNaN(t.getTime())){note("قالب تاریخ درست نیست.");return;}
 saveMeta({start:t.toISOString(),talkedAt:m.talkedAt,best:m.best});
};
setInterval(tick,1000);

// ---------- ping ----------
$("ping").onclick=function(){
 var mine=S.pings.filter(function(x){return x.uid===me.id;})[0];
 B.put("pings",me.id||"me",{uid:me.id,ts:Date.now(),n:(mine?mine.n:0)+1}).catch(fail);
};
function renderPing(){
 var mine=S.pings.filter(function(x){return x.uid===me.id;})[0],oth=S.pings.filter(function(x){return x.uid!==me.id;})[0];
 $("pcount").textContent=fa(S.pings.reduce(function(a,x){return a+(x.n||0);},0));
 $("pinfo").textContent=oth?"آخرین دلتنگیِ او: "+ago(oth.ts):(mine?"آخرین دلتنگیِ تو: "+ago(mine.ts):"");
}

// ---------- letters ----------
var SL={mahdi:"مهدی",sahar:"سحر"};
var AV={mahdi:["🐉","🛡️","🧙‍♂️","🚀","🤖","🏴‍☠️"],sahar:["🦄","🧚‍♀️","🧜‍♀️","👸","🦋","🌈"]};
AV={mahdi:["m1","m2","m3","m4","m5","m6"],sahar:["s1","s2","s3","s4","s5","s6"]};
var FACE='<circle cx="41" cy="56" r="2.8" fill="#3a2a2a"/><circle cx="59" cy="56" r="2.8" fill="#3a2a2a"/><circle cx="36" cy="63" r="4" fill="#ff9bb0" opacity=".6"/><circle cx="64" cy="63" r="4" fill="#ff9bb0" opacity=".6"/><path d="M44 66q6 6 12 0" stroke="#3a2a2a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
function mk(bg,b,f){return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="'+bg+'"/>'+b+'<circle cx="50" cy="56" r="25" fill="#ffd8bd"/>'+FACE+f+'</svg>';}
function hb(c){return '<path d="M23 60Q18 20 50 20Q82 20 77 60Q72 40 50 40Q28 40 23 60Z" fill="'+c+'"/>';}
function hf(c){return '<path d="M26 54Q30 32 50 32Q70 32 74 54Q62 42 50 46Q38 42 26 54Z" fill="'+c+'"/>';}
function hl(c){return '<path d="M22 72Q14 18 50 18Q86 18 78 72L80 88L20 88Z" fill="'+c+'"/>';}
var STAR='<path d="M50 16l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z" fill="#ffd54f"/>';
var SVG={
 s1:mk('#ffe3f0','<ellipse cx="20" cy="48" rx="13" ry="22" fill="#bfe6ff" transform="rotate(-20 20 48)"/><ellipse cx="80" cy="48" rx="13" ry="22" fill="#bfe6ff" transform="rotate(20 80 48)"/>'+hb('#ff8fb8'),hf('#ff8fb8')+'<circle cx="32" cy="31" r="5" fill="#fff"/><circle cx="50" cy="26" r="6" fill="#ffd54f"/><circle cx="68" cy="31" r="5" fill="#fff"/>'),
 s2:mk('#f3e6ff',hl('#9b6bd6'),hf('#9b6bd6')+'<path d="M34 30L38 18L46 27L50 14L54 27L62 18L66 30Z" fill="#ffc83d"/><circle cx="50" cy="14" r="3" fill="#ff6b9a"/>'),
 s3:mk('#dff7f4',hl('#2bb5a6'),hf('#2bb5a6')+'<path d="M62 34q8-9 15 0q-2 9-15 0Z" fill="#ffb3c7"/><circle cx="36" cy="34" r="3" fill="#fff"/>'),
 s4:mk('#fff0d9','<path d="M30 30L26 12L42 24Z" fill="#fff"/><path d="M70 30L74 12L58 24Z" fill="#fff"/>'+hb('#ffa6d5'),hf('#ffa6d5')+'<path d="M50 4L44 28L56 28Z" fill="#ffe27a"/><circle cx="34" cy="38" r="3" fill="#b28cff"/><circle cx="66" cy="38" r="3" fill="#7fd6ff"/>'),
 s5:mk('#efe4ff',hb('#5b3a8c'),hf('#5b3a8c')+'<path d="M24 36L76 36L50 4Z" fill="#6a3fb0"/><rect x="19" y="33" width="62" height="8" rx="4" fill="#7d52c7"/>'+STAR),
 s6:mk('#ffe9e0','<path d="M26 40L24 12L46 30Z" fill="#c0805a"/><path d="M74 40L76 12L54 30Z" fill="#c0805a"/><path d="M29 34L28 21L39 30Z" fill="#ffb3c7"/><path d="M71 34L72 21L61 30Z" fill="#ffb3c7"/>'+hb('#c0805a'),hf('#c0805a')),
 m1:mk('#dde8ff','','<path d="M24 50Q20 16 50 16Q80 16 76 50Z" fill="#aab6c8"/><rect x="24" y="43" width="52" height="7" rx="3" fill="#8794a8"/><path d="M50 16Q60 2 76 8Q64 14 58 20Z" fill="#e8505b"/>'),
 m2:mk('#e6e0ff','','<path d="M32 70Q50 98 68 70Q58 77 50 76Q42 77 32 70Z" fill="#eee"/><path d="M22 38L78 38L56 6Q50 0 44 6Z" fill="#3b4fc4"/><rect x="18" y="34" width="64" height="8" rx="4" fill="#4a5fd6"/>'+STAR),
 m3:mk('#d9f1ff',hb('#5a3a2a'),hf('#5a3a2a')+'<path d="M24 44Q50 26 76 44L76 36Q50 14 24 36Z" fill="#d93a3a"/><circle cx="40" cy="36" r="2" fill="#fff"/><circle cx="52" cy="30" r="2" fill="#fff"/><circle cx="64" cy="36" r="2" fill="#fff"/><path d="M76 38l12 6-10 4Z" fill="#d93a3a"/><path d="M34 50L70 44" stroke="#222" stroke-width="2"/><ellipse cx="59" cy="56" rx="6" ry="5.5" fill="#222"/>'),
 m4:mk('#1f2a52','<circle cx="14" cy="16" r="1.6" fill="#fff"/><circle cx="86" cy="24" r="1.6" fill="#fff"/><circle cx="80" cy="86" r="1.6" fill="#fff"/><circle cx="50" cy="54" r="35" fill="#e9eef7"/><circle cx="50" cy="56" r="27" fill="#2c3a63"/>','<circle cx="50" cy="56" r="28" fill="none" stroke="#e9eef7" stroke-width="6"/>'),
 m5:mk('#def5dc','<path d="M38 24L40 6L50 18Z" fill="#ffcf5c"/><path d="M62 24L60 6L50 18Z" fill="#ffcf5c"/>'+hb('#4fae6b'),hf('#4fae6b')),
 m6:mk('#ffeccc','<circle cx="28" cy="28" r="10" fill="#b07a4f"/><circle cx="72" cy="28" r="10" fill="#b07a4f"/><circle cx="28" cy="28" r="5" fill="#e7b98d"/><circle cx="72" cy="28" r="5" fill="#e7b98d"/>'+hb('#b07a4f'),hf('#b07a4f'))
};
$("gp-mahdi").innerHTML=SVG.m1;$("gp-sahar").innerHTML=SVG.s1;$("copydid").parentNode.hidden=true;
function avEl(uid){var p0=profOf(uid),sl=p0&&p0.slot==="sahar"?"s":"m",s0=el("span","av "+sl);s0.innerHTML=SVG[p0&&p0.av]||SVG[sl+"1"];return s0;}
function who(uid){var l=plabel(uid);return l||(uid===me.id?"من":(names[uid]||"او"));}
function plabel(uid){var p=profOf(uid);return p&&SL[p.slot]||"";}
function author(uid){return uid===me.id?"من":(plabel(uid)||names[uid]||"او");}
function renderLetters(){
 var box=$("llist");box.textContent="";
 var all=S.letters.map(function(x){x.shared=1;return x;}).concat(S.pletters.map(function(x){x.shared=0;return x;})).sort(function(a,b){return b.ts-a.ts;});
 if(!all.length){box.appendChild(el("div","empty","هنوز نامه‌ای نیست. هر چی تو دلته بنویس."));return;}
 all.forEach(function(l){
  var it=el("div","item"),m=el("div","m"),a=el("span");
  a.appendChild(document.createTextNode(author(l.uid)+" · "+jf.format(new Date(l.ts))+" "));
  a.appendChild(el("span","tag",l.shared?"برای هر دو":"فقط برای من"));
  m.appendChild(a);
  if(l.uid===me.id){var x=el("button","x","حذف");x.onclick=async function(){if(await cfm("این نامه حذف شه؟"))B.del(l.shared?"letters":PC(),l.id).catch(fail);};m.appendChild(x);}
  it.appendChild(m);it.appendChild(el("div","t",(l.openAt&&l.openAt>Date.now()&&l.uid!==me.id)?"این نامه در "+jf.format(new Date(l.openAt))+" باز می‌شه.":l.text));box.appendChild(it);
 });
}
$("lsave").onclick=function(){
 var v=$("lt").value.trim();if(!v)return;var id="l"+Date.now(),sh=$("lshare").checked;
 B.put(sh?"letters":PC(),id,{uid:me.id,text:v,ts:Date.now(),openAt:sh&&$("lopen").value?new Date($("lopen").value+"T08:00:00").getTime():0}).then(function(){$("lt").value="";}).catch(fail);
};

// ---------- memories ----------
function renderMems(){
 var box=$("mlist");box.textContent="";
 if(!S.mems.length){box.appendChild(el("div","empty","اولین خاطره‌ی خوبتون رو اضافه کنید."));return;}
 S.mems.slice().sort(function(a,b){return new Date(a.date)-new Date(b.date);}).forEach(function(l){
  var it=el("div","item"),m=el("div","m");
  m.appendChild(el("span",null,jf.format(new Date(l.date))+" · "+author(l.uid)));
  if(l.uid===me.id||(hasAdmins()&&isAdmin())){var x=el("button","x","حذف");x.onclick=async function(){if(await cfm("این خاطره حذف شه؟"))B.del("mems",l.id).catch(fail);};m.appendChild(x);}
  it.appendChild(m);it.appendChild(el("b",null,l.title));if(l.text)it.appendChild(el("div","t",l.text));box.appendChild(it);
 });
}
$("msave").onclick=function(){
 var t=$("mt").value.trim(),d=$("md").value;if(!t||!d)return;
 B.put("mems","m"+Date.now(),{uid:me.id,title:t,date:d+"T12:00:00",text:$("mx").value.trim()}).then(function(){$("mt").value="";$("mx").value="";}).catch(fail);
};

// ---------- mood ----------
var faces=["😞","😕","😐","🙂","😊"],mn=["خیلی بد","بد","معمولی","خوب","عالی"];
function renderMood(){
 var box=$("moods");box.textContent="";var tk=dk(new Date());
 var mineT=S.moods.filter(function(x){return x.d===tk&&x.uid===me.id;})[0];
 faces.forEach(function(f,i){
  var b=el("button",mineT&&mineT.v===i+1?"on":"",f);b.title=mn[i];b.setAttribute("aria-label",mn[i]);
  b.onclick=function(){B.put("moods",tk+"_"+(me.id||"me"),{uid:me.id,d:tk,v:i+1}).catch(fail);};box.appendChild(b);
 });
 var svg=$("chart"),ns="http://www.w3.org/2000/svg";svg.textContent="";
 function bar(x,v,c){var r=document.createElementNS(ns,"rect"),h=v?v*26:4;r.setAttribute("x",x);r.setAttribute("y",140-h);r.setAttribute("width",8);r.setAttribute("height",h);r.setAttribute("rx",3);r.setAttribute("fill",v?c:"var(--s2)");svg.appendChild(r);}
 for(var i=0;i<14;i++){
  var k=dk(new Date(Date.now()-(13-i)*D)),sx=280-(i+1)*20+1;
  var a=S.moods.filter(function(x){return x.d===k&&x.uid===me.id;})[0],b=S.moods.filter(function(x){return x.d===k&&x.uid!==me.id;})[0];
  bar(sx+10,a?a.v:0,"var(--ac)");bar(sx,b?b.v:0,"var(--wm)");
 }
}

// ---------- chat ----------
function renderChat(){
 var box=$("chatlog"),near=box.scrollHeight-box.scrollTop-box.clientHeight<90||!box.childElementCount;
 box.textContent="";
 var all=S.chat.slice().sort(function(a,b){return a.ts-b.ts;});var lastMineId="";all.forEach(function(c){if(isMine(c))lastMineId=c.id;});
 if(!all.length)box.appendChild(el("div","empty","هنوز پیامی نیست. اولین پیام رو بفرست."));
 all.forEach(function(c){
  var mine=isMine(c),m=el("div","msg "+(mine?"me":"o"));
  var nm=el("b","n");nm.appendChild(avEl(c.uid));nm.appendChild(document.createTextNode(who(c.uid)));m.appendChild(nm);m.appendChild(document.createTextNode(c.text));
  m.appendChild(el("small",null,new Date(c.ts).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"})));
  var rs=c.reacts||{},rk=Object.keys(rs);if(rk.length){var rr=el("div","rx");rk.forEach(function(u){rr.appendChild(el("span",null,rs[u]));});m.appendChild(rr);}if(c.edited)m.appendChild(el("small",null,"ویرایش‌شده"));if(mine&&c.id===lastMineId&&seenOk(c))m.appendChild(el("small",null,"دیده شد"));m.onclick=function(){openSheet(c,mine);};
  box.appendChild(m);
 });
 if(near)box.scrollTop=box.scrollHeight;
 if($("s-chat").classList.contains("on")&&!document.hidden){var no=0;S.chat.forEach(function(x){if(!isMine(x)&&x.ts>no)no=x.ts;});var ms=S.seen.filter(function(x){return x.uid===me.id;})[0];if(no&&(!ms||ms.ts<no))B.put("seen",me.id||"me",{uid:me.id,ts:Date.now()}).catch(function(){});}
 var d=$("dot");d.style.display=unread?"block":"none";d.textContent=fa(unread);document.title=(unread?"("+fa(unread)+") ":"")+"مهدی و سحر";
}
function sendChat(){var v=$("cmsg").value.trim();if(!v)return;$("cmsg").value="";B.put("chat","c"+Date.now()+"_"+DID,{uid:me.id,did:DID,text:v,ts:Date.now()}).catch(fail);}
$("csend").onclick=sendChat;
$("cmsg").onkeydown=function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendChat();}};

var CB=["","#fde2e4","#fff1e6","#e8f5e1","#dfe9fd","#ece4fb","#d9d2c5","#2a2438","#101826"];
function applyCB(c){$("cpanel").style.background=c||"";var b=$("swt").children;for(var i=0;i<b.length;i++)b[i].className=CB[i]===c?"on":"";try{localStorage.setItem(KEY+"cb",c);}catch(e){}}
CB.forEach(function(c){var b=el("button");b.style.background=c||"var(--s1)";b.setAttribute("aria-label","رنگ پس‌زمینه‌ی چت");b.onclick=function(){applyCB(c);};$("swt").appendChild(b);});
var cb0="";try{cb0=localStorage.getItem(KEY+"cb")||"";}catch(e){}applyCB(cb0);
// ---------- settings ----------
var owner=false,opts={snd:1,sec:1};
try{var o0=JSON.parse(localStorage.getItem(KEY+"opts")||"null");if(o0)opts=o0;}catch(e){}
function saveOpts(){try{localStorage.setItem(KEY+"opts",JSON.stringify(opts));}catch(e){}}
function applyOpts(){$("opt-snd").checked=!!opts.snd;$("opt-sec").checked=!!opts.sec;$("ss").parentNode.hidden=!opts.sec;}
$("opt-snd").onchange=function(){opts.snd=this.checked?1:0;saveOpts();};
$("opt-sec").onchange=function(){opts.sec=this.checked?1:0;saveOpts();applyOpts();};
applyOpts();
function beep(){try{var a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=660;g.gain.value=.08;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.12);}catch(e){}}
function saveAdmins(a){B.put("config","admin",{ids:a}).catch(fail);}
function rowEl(){var r=el("div","item");r.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;margin-bottom:8px";return r;}
function renderSet(){
 var mp=myProf();
 $("set-av").textContent="";if(mp)$("set-av").appendChild(avEl(me.id));
 $("set-name").textContent=mp?(SL[mp.slot]||""):"";
 $("set-role").textContent=hasAdmins()&&isAdmin()?"ادمین":"";
 var show=hasAdmins()?isAdmin():true;$("adminp").hidden=!show;
 if(!show)return;
 var l=$("adminlist");l.textContent="";
 var sl=(S.cfg&&S.cfg.slots)||[];
 ["mahdi","sahar"].forEach(function(k){var on=sl.indexOf(k)>-1,r=rowEl();r.appendChild(el("span",null,SL[k]));var x=el("button","x",on?"ادمین است؛ برداشتن":"ادمین کن");x.onclick=function(){B.put("config","admin",{slots:on?sl.filter(function(z){return z!==k;}):sl.concat([k])}).catch(fail);};r.appendChild(x);l.appendChild(r);});
 var pl=$("proflist");pl.textContent="";
 S.prof.forEach(function(p){var r=rowEl(),s=el("span");s.appendChild(avEl(p.uid));s.appendChild(document.createTextNode(SL[p.slot]||p.slot));r.appendChild(s);var x=el("button","x","آزاد کردن");x.onclick=async function(){if(await cfm("این پروفایل آزاد شه؟"))B.del("profiles",p.id).catch(fail);};r.appendChild(x);pl.appendChild(r);});
}
$("adadd").onclick=function(){var v=$("adid").value.trim().toUpperCase();if(!/^D-[A-Z0-9]{6}$/.test(v)){toast("شناسه معتبر نیست.");return;}var ids=((S.cfg&&S.cfg.ids)||[]).slice();if(ids.indexOf(v)<0)ids.push(v);saveAdmins(ids);$("adid").value="";};
$("clrchat").onclick=async function(){if(!await cfm("همه‌ی پیام‌های چت پاک بشه؟ این کار برگشت نداره."))return;S.chat.slice().forEach(function(c){B.del("chat",c.id).catch(fail);});};
$("copydid").onclick=function(){try{navigator.clipboard.writeText(DID);$("copydid").textContent="کپی شد";setTimeout(function(){$("copydid").textContent="کپی شناسه";},1500);}catch(e){}};
$("admact").appendChild($("restart"));$("setapp").appendChild($("setstart"));
$("setapp").appendChild($("themes"));$("setapp").appendChild($("chprof"));
$("gear").onclick=function(){btns.forEach(function(x){x.classList.remove("on");});document.querySelectorAll("section").forEach(function(s){s.classList.toggle("on",s.id==="s-set");});window.scrollTo(0,0);};
// ---------- extras ----------
var RNG=14,QS=["بهترین خاطره‌ات از ما چیه؟","یه چیز کوچیک که حالمو خوب می‌کنه چیه؟","اگه فردا هیچ کاری نداشتیم کجا می‌رفتیم؟","اولین باری که دیدمت چه حسی داشتی؟","چه آهنگی منو یاد تو می‌ندازه؟","یه عادت من که دوستش داری چیه؟","بزرگ‌ترین آرزوت برای سال بعد چیه؟","چه غذایی رو دوست داری با هم بپزیم؟","یه چیزی که ازم یاد گرفتی چیه؟","بهترین هدیه‌ای که گرفتی چی بود؟","دلت می‌خواد کجا با هم زندگی کنیم؟","یه لحظه‌ی خنده‌دار از ما یادته؟","چی باعث می‌شه احساس امنیت کنی؟","یه کار کوچیک که امروز می‌تونم برات بکنم چیه؟"];
// message sheet, reactions, edit
var sheet=el("div");sheet.id="sheet";sheet.hidden=true;document.body.appendChild(sheet);
function react(c,e){var r=Object.assign({},c.reacts||{}),k=me.id||"me";if(r[k]===e)delete r[k];else r[k]=e;var d=Object.assign({},c);delete d.id;d.reacts=r;B.put("chat",c.id,d).catch(fail);}
function openSheet(c,mine){
 sheet.textContent="";sheet.hidden=false;
 var box=el("div","sh"),rr=el("div","shr");sheet.appendChild(box);
 function close(){sheet.hidden=true;}
 ["❤️","😂","👍","😢","🔥","🙏"].forEach(function(e){var b=el("button",null,e);b.onclick=function(){close();react(c,e);};rr.appendChild(b);});box.appendChild(rr);
 function add(t,f){var b=el("button","btn g",t);b.onclick=function(){close();f();};box.appendChild(b);}
 add("کپی متن",function(){try{navigator.clipboard.writeText(c.text);}catch(e){}});
 if(mine)add("ویرایش",async function(){var v=await ask("ویرایش پیام:",c.text);if(v&&v.trim()&&v.trim()!==c.text){var d=Object.assign({},c);delete d.id;d.text=v.trim();d.edited=1;B.put("chat",c.id,d).catch(fail);}});
 if(mine||(hasAdmins()&&isAdmin()))add("حذف",async function(){if(await cfm("این پیام حذف شه؟"))B.del("chat",c.id).catch(fail);});
 add("بستن",close);
 sheet.onclick=function(e){if(e.target===sheet)close();};
}
function seenOk(c){var o=S.seen.filter(function(x){return x.uid!==me.id;})[0];return !!o&&o.ts>=c.ts;}
function notify(x){if(!opts.ntf||!document.hidden||!window.Notification||Notification.permission!=="granted")return;try{new Notification(who(x.uid),{body:x.text});}catch(e){}}
// typing
function renderTyping(){var o=S.typing.filter(function(x){return x.uid!==me.id&&Date.now()-x.ts<5000;})[0];$("typing").textContent=o?who(o.uid)+" در حال نوشتن…":"";}
setInterval(renderTyping,2000);
var lastTy=0;$("cmsg").addEventListener("input",function(){var n=Date.now();if(n-lastTy>2500){lastTy=n;B.put("typing",me.id||"me",{uid:me.id,ts:n}).catch(function(){});}});
// mood chart 14/30 + best days
function renderMood(){
 var box=$("moods");box.textContent="";var tk=dk(new Date());
 var mineT=S.moods.filter(function(x){return x.d===tk&&x.uid===me.id;})[0];
 faces.forEach(function(f,i){var b=el("button",mineT&&mineT.v===i+1?"on":"",f);b.title=mn[i];b.setAttribute("aria-label",mn[i]);b.onclick=function(){B.put("moods",tk+"_"+(me.id||"me"),{uid:me.id,d:tk,v:i+1}).catch(fail);};box.appendChild(b);});
 var svg=$("chart"),ns="http://www.w3.org/2000/svg",sw=280/RNG,bw=sw/2-1.5;svg.textContent="";
 function bar(x,v,c){var r=document.createElementNS(ns,"rect"),h=v?v*26:4;r.setAttribute("x",x);r.setAttribute("y",140-h);r.setAttribute("width",bw);r.setAttribute("height",h);r.setAttribute("rx",Math.min(3,bw/2));r.setAttribute("fill",v?c:"var(--s2)");svg.appendChild(r);}
 for(var i=0;i<RNG;i++){var k=dk(new Date(Date.now()-(RNG-1-i)*D)),sx=280-(i+1)*sw+1;
  var a=S.moods.filter(function(x){return x.d===k&&x.uid===me.id;})[0],b=S.moods.filter(function(x){return x.d===k&&x.uid!==me.id;})[0];
  bar(sx+bw+1,a?a.v:0,"var(--ac)");bar(sx,b?b.v:0,"var(--wm)");}
 mx();
}
function mx(){
 var s=$("s-mood"),p=$("mxp");
 if(!p){p=el("div");p.id="mxp";s.appendChild(p);var seg=el("div","seg");seg.id="rseg";[["۱۴ روز",14],["۳۰ روز",30]].forEach(function(t){var b=el("button",null,t[0]);b.onclick=function(){RNG=t[1];renderMood();};seg.appendChild(b);});p.appendChild(seg);var bp0=el("div","panel");bp0.id="best2";p.appendChild(bp0);}
 var bs=$("rseg").children;bs[0].className=RNG===14?"on":"";bs[1].className=RNG===30?"on":"";
 $("chart").parentNode.querySelector(".lab").textContent="آخرین "+fa(RNG)+" روز";
 var by={};S.moods.forEach(function(x){(by[x.d]=by[x.d]||{})[x.uid===me.id?"a":"b"]=x.v;});
 var days=Object.keys(by).filter(function(d){return by[d].a>=4&&by[d].b>=4;}).sort().reverse().slice(0,6),bp=$("best2");
 bp.textContent="";bp.appendChild(el("div","lab","بهترین روزها (هر دو حال خوب داشتید)"));
 if(!days.length)bp.appendChild(el("div","since","هنوز روزی ثبت نشده."));
 days.forEach(function(d){bp.appendChild(el("div","since",jf.format(new Date(d+"T12:00:00"))));});
}
// us: question, dates, goals, songs
function nextDate(d,yr){var t=new Date(d+"T00:00:00"),n=new Date();n.setHours(0,0,0,0);if(yr){t.setFullYear(n.getFullYear());if(t<n)t.setFullYear(n.getFullYear()+1);}return t;}
function renderUs(){
 var td=dk(new Date()),ma=S.answers.filter(function(x){return x.d===td&&x.uid===me.id;})[0],oa=S.answers.filter(function(x){return x.d===td&&x.uid!==me.id;})[0];
 $("qtext").textContent=QS[Math.floor(new Date(td+"T00:00:00").getTime()/D)%QS.length];
 $("qa").hidden=!!ma;$("qsave").hidden=!!ma;
 var qa=$("qans");qa.textContent="";
 if(ma){qa.appendChild(el("div","item","من: "+ma.text));qa.appendChild(el("div","item",oa?who(oa.uid)+": "+oa.text:"هنوز جواب نداده."));}else if(oa)qa.appendChild(el("div","since","او جواب داده. بعد از ثبت جواب تو، جوابش دیده می‌شه."));
 var l=$("dlist");l.textContent="";
 var arr=S.dates.map(function(x){return {x:x,t:nextDate(x.date,x.yr)};}).sort(function(a,b){return a.t-b.t;});
 if(!arr.length)l.appendChild(el("div","since","هنوز تاریخی ثبت نشده."));
 arr.forEach(function(o){var x=o.x,n=Math.round((o.t-new Date().setHours(0,0,0,0))/D),r=rowEl(),s=el("span");s.appendChild(document.createTextNode(x.title+" · "+jf.format(o.t)));r.appendChild(s);r.appendChild(el("b",null,n===0?"امروز":n>0?fa(n)+" روز مانده":fa(-n)+" روز گذشته"));if(x.uid===me.id||(hasAdmins()&&isAdmin())){var d=el("button","x","حذف");d.onclick=function(){B.del("dates",x.id).catch(fail);};r.appendChild(d);}l.appendChild(r);});
 var g=$("glist");g.textContent="";
 if(!S.goals.length)g.appendChild(el("div","since","هنوز هدفی ثبت نشده."));
 S.goals.slice().sort(function(a,b){return a.ts-b.ts;}).forEach(function(x){var r=rowEl(),lab=el("label"),cb=el("input");cb.type="checkbox";cb.checked=!!x.done;cb.onchange=function(){var d=Object.assign({},x);delete d.id;d.done=cb.checked?1:0;B.put("goals",x.id,d).catch(fail);};lab.appendChild(cb);lab.appendChild(document.createTextNode(" "+x.text));if(x.done)lab.style.textDecoration="line-through";r.appendChild(lab);var d=el("button","x","حذف");d.onclick=function(){B.del("goals",x.id).catch(fail);};r.appendChild(d);g.appendChild(r);});
 var sl=$("slist");sl.textContent="";
 S.songs.slice().sort(function(a,b){return b.ts-a.ts;}).forEach(function(x){var r=rowEl(),s=el("span",null,x.title);if(/^https?:\/\//.test(x.link||"")){var a=el("a",null," ↗");a.href=x.link;a.target="_blank";a.rel="noopener";s.appendChild(a);}r.appendChild(s);if(x.uid===me.id){var d=el("button","x","حذف");d.onclick=function(){B.del("songs",x.id).catch(fail);};r.appendChild(d);}sl.appendChild(r);});
}
$("dadd").onclick=function(){var t=$("dt").value.trim(),d=$("dd").value;if(!t||!d)return;B.put("dates","d"+Date.now(),{uid:me.id,title:t,date:d,yr:$("dy").checked?1:0,ts:Date.now()}).then(function(){$("dt").value="";$("dd").value="";}).catch(fail);};
$("gadd").onclick=function(){var t=$("gt").value.trim();if(!t)return;B.put("goals","g"+Date.now(),{uid:me.id,text:t,done:0,ts:Date.now()}).then(function(){$("gt").value="";}).catch(fail);};
$("sadd").onclick=function(){var t=$("pt").value.trim();if(!t)return;B.put("songs","s"+Date.now(),{uid:me.id,title:t,link:$("pl").value.trim(),ts:Date.now()}).then(function(){$("pt").value="";$("pl").value="";}).catch(fail);};
$("qsave").onclick=function(){var t=$("qa").value.trim();if(!t)return;var d=dk(new Date());B.put("answers",d+"_"+(me.id||"me"),{uid:me.id,d:d,text:t,ts:Date.now()}).then(function(){$("qa").value="";}).catch(fail);};
// app lock
async function sha(s){var b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("ms:"+s));return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0");}).join("");}
var lockEl=el("div");lockEl.id="lock";lockEl.hidden=true;lockEl.innerHTML='<h2>قفل</h2><p class="h">رمز رو وارد کن</p><input type="password" inputmode="numeric" id="pin" maxlength="8" style="text-align:center;letter-spacing:8px;font-size:24px"><button class="btn" id="pinok">باز کردن</button><div class="since" id="pinmsg"></div>';
document.body.appendChild(lockEl);
function getLock(){try{return localStorage.getItem(KEY+"lock")||"";}catch(e){return "";}}
function showLock(){if(getLock()){lockEl.hidden=false;$("pin").value="";}}
$("pinok").onclick=async function(){var h=await sha($("pin").value);if(h===getLock()){lockEl.hidden=true;$("pinmsg").textContent="";}else $("pinmsg").textContent="رمز درست نیست.";};
$("pin").onkeydown=function(e){if(e.key==="Enter")$("pinok").click();};
var hidT=0;document.addEventListener("visibilitychange",function(){if(document.hidden)hidT=Date.now();else if(hidT&&Date.now()-hidT>30000)showLock();});
showLock();
// extra settings
(function(){
 var sa=$("setapp"),th0=$("themes");
 var lb=el("button","btn g",getLock()?"تغییر رمز قفل":"فعال‌سازی قفل برنامه"),rb=el("button","btn g","حذف قفل");rb.hidden=!getLock();
 lb.onclick=async function(){var p=await ask("رمز جدید (۴ تا ۸ رقم انگلیسی):");if(!p)return;if(!/^[0-9]{4,8}$/.test(p)){note("رمز باید ۴ تا ۸ رقم باشه.");return;}try{localStorage.setItem(KEY+"lock",await sha(p));}catch(e){}lb.textContent="تغییر رمز قفل";rb.hidden=false;};
 rb.onclick=async function(){if(await cfm("قفل حذف شه؟")){try{localStorage.removeItem(KEY+"lock");}catch(e){}rb.hidden=true;lb.textContent="فعال‌سازی قفل برنامه";}};
 var nl=el("label","chk"),nc=el("input");nc.type="checkbox";nc.checked=!!opts.ntf;
 nc.onchange=function(){if(nc.checked&&window.Notification){Notification.requestPermission().then(function(p){opts.ntf=p==="granted"?1:0;nc.checked=!!opts.ntf;saveOpts();});}else{opts.ntf=0;nc.checked=false;saveOpts();}};
 nl.appendChild(nc);nl.appendChild(document.createTextNode(" اعلان پیام جدید (وقتی برنامه در پس‌زمینه باز است)"));
 sa.insertBefore(nl,th0);sa.appendChild(lb);sa.appendChild(rb);
 try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){var t="";try{t=localStorage.getItem(KEY+"theme");}catch(e){}if(t==="auto")applyTheme("auto");});}catch(e){}
 setTimeout(function(){if(new Date().getHours()>=17&&!S.moods.some(function(x){return x.d===dk(new Date())&&x.uid===me.id;}))toast("امروز هنوز حالت رو ثبت نکردی.");},6000);
})();
// ---------- music ----------
var AC=null,master=null,bus=null,playing=false,mp0=0,mc0=0,nextS=0,mTimer=null,vol=.5,wasPl=false,justRes=0;
var SONG=80;
try{var sv=localStorage.getItem(KEY+"vol");if(sv!==null)vol=Math.min(1,Math.max(0,+sv));}catch(e){}
var mpan=el("div","panel");mpan.id="mpan";
mpan.innerHTML='<div class="lab" style="margin:0 0 8px">آهنگ زمینه</div><div class="mpr"><button class="mpb" id="mb">⏪ ۱۰</button><button class="mpb" id="mp">▶</button><button class="mpb" id="mf">۱۰ ⏩</button></div><input type="range" id="msk" min="0" max="'+SONG+'" step="1" value="0"><div class="since" id="mtm" style="direction:ltr;margin:0"></div><div class="lab" style="margin:8px 0 0">صدا</div><input type="range" id="mvol" min="0" max="100" step="1"><div class="since" id="mhint" style="margin:0"></div>';
mpan.hidden=true;document.body.appendChild(mpan);var mbtn=el("button","x","♪");mbtn.id="mbtn";mbtn.setAttribute("aria-label","آهنگ");mbtn.style.cssText="font-size:20px;color:var(--tx)";mbtn.onclick=function(){mpan.hidden=!mpan.hidden;};$("gear").parentNode.insertBefore(mbtn,$("gear"));document.addEventListener("click",function(e){if(!mpan.hidden&&!mpan.contains(e.target)&&!mbtn.contains(e.target))mpan.hidden=true;});
function ft(s){s=Math.floor(s);return Math.floor(s/60)+":"+(s%60<10?"0":"")+s%60;}
$("mp").onclick=function(){if(Date.now()-justRes<700)return;if(playing)mPause();else mPlay();};
$("mb").onclick=function(){mSeek(posNow()%SONG-10);};
$("mf").onclick=function(){mSeek(posNow()%SONG+10);};
$("msk").onchange=function(){mSeek(+this.value);};
$("mvol").value=Math.round(vol*100);
$("mvol").oninput=function(){vol=this.value/100;try{localStorage.setItem(KEY+"vol",vol);}catch(e){}if(master)master.gain.setTargetAtTime(vol,AC.currentTime,.03);};
["pointerdown","keydown"].forEach(function(ev){document.addEventListener(ev,function f(){document.removeEventListener(ev,f,true);if(AC&&AC.state==="suspended"){justRes=Date.now();AC.resume();}},true);});
document.addEventListener("visibilitychange",function(){if(document.hidden){wasPl=isP();if(isP())mPause();}else if(wasPl){wasPl=false;mPlay();}});
(function(){var sl=el("label","chk"),sc=el("input");sc.type="checkbox";sc.checked=opts.mus!==0;sc.onchange=function(){opts.mus=sc.checked?1:0;saveOpts();};sl.appendChild(sc);sl.appendChild(document.createTextNode(" پخش آهنگ هنگام باز شدن برنامه"));$("setapp").insertBefore(sl,$("themes"));})();
var MUSIC_SRC="music.mp3",needUn=false,NOSYNTH=true,AU=window.__AU||new Audio(),failed=false,wantF=false;
if(!AU.src)AU.src=MUSIC_SRC;AU.loop=true;AU.preload="auto";
function sPlay(){}function sPause(){}function sSeek(){}function sPos(){return 0;}
function sUI(){$("mp").textContent="▶";$("mtm").textContent="";$("mhint").textContent="آهنگ هنوز اضافه نشده.";}
function isP(){return failed?playing:wantF;}
function fallback(){if(failed)return;failed=true;var w=wantF;wantF=false;if(w)sPlay();else mUI();}
AU.addEventListener("error",fallback);
setTimeout(function(){if(!failed&&AU.readyState<2&&wantF)fallback();},9000);
function posNow(){return failed?sPos():AU.currentTime;}
function mPlay(p){if(failed){sPlay(p);return;}wantF=true;AU.volume=vol;if(p!==undefined){try{AU.currentTime=p;}catch(e){}}var pr=AU.play();if(pr&&pr.catch)pr.catch(function(err){if(err&&err.name==="NotAllowedError"){AU.muted=true;needUn=true;var p2=AU.play();if(p2&&p2.catch)p2.catch(function(){});}else if(err&&err.name!=="AbortError")fallback();mUI();});mUI();}
function mPause(){if(failed){sPause();return;}wantF=false;AU.pause();mUI();}
function mSeek(p){if(failed){sSeek(p);return;}var d=AU.duration||SONG;try{AU.currentTime=((p%d)+d)%d;}catch(e){}mUI();}
function mUI(){if(failed){sUI();return;}var d=AU.duration||0,p=AU.currentTime||0,run=!AU.paused;$("mp").textContent=run?"⏸":"▶";if(document.activeElement!==$("msk")){$("msk").max=d||SONG;$("msk").value=p;}$("mtm").textContent=ft(p)+" / "+ft(d);$("mhint").textContent=(wantF&&!run)||needUn?"برای شنیدن صدا یه بار صفحه رو لمس کن.":"";}
["timeupdate","play","pause","loadedmetadata"].forEach(function(ev){AU.addEventListener(ev,mUI);});
$("mp").onclick=function(){if(Date.now()-justRes<700)return;if(isP())mPause();else mPlay();};
$("mb").onclick=function(){mSeek(posNow()-10);};
$("mf").onclick=function(){mSeek(posNow()+10);};
$("mvol").oninput=function(){vol=this.value/100;try{localStorage.setItem(KEY+"vol",vol);}catch(e){}AU.volume=vol;if(master)master.gain.setTargetAtTime(vol,AC.currentTime,.03);};
["pointerdown","keydown"].forEach(function(ev){document.addEventListener(ev,function(){if(needUn){AU.muted=false;needUn=false;mUI();}if(!failed&&wantF&&AU.paused){justRes=Date.now();var pr=AU.play();if(pr&&pr.catch)pr.catch(function(){});}},true);});
AU.volume=vol;
mUI();
if(opts.mus!==0){try{mPlay();}catch(e){}}
// ---------- jalali ----------
var PF=new Intl.DateTimeFormat("en-u-ca-persian-nu-latn",{year:"numeric",month:"numeric",day:"numeric"}),fy=new Intl.NumberFormat("fa-IR",{useGrouping:false});
function g2j(d){var o={};PF.formatToParts(d).forEach(function(p){if(p.type!=="literal")o[p.type]=+p.value;});return [o.year,o.month,o.day];}
function j2g(y,m,d){var t=y*10000+m*100+d,g=new Date(y+621,2,21+Math.round((m-1)*30.44)+d-1,12);for(var i=0;i<70;i++){var j=g2j(g),k=j[0]*10000+j[1]*100+j[2];if(k===t)return g;g=new Date(g.getTime()+(k<t?D:-D));}return g;}
var JM=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
function mkJ(inp){
 var w=el("div","jp");w.id=inp.id;
 var sd=el("select"),sm=el("select"),sy=el("select");
 function opt(s,v,t){var o=el("option",null,t);o.value=v;s.appendChild(o);}
 opt(sd,"","روز");for(var i=1;i<=31;i++)opt(sd,i,fa(i));
 opt(sm,"","ماه");JM.forEach(function(n,i){opt(sm,i+1,n);});
 var cy=g2j(new Date())[0];opt(sy,"","سال");for(var y=cy+12;y>=cy-30;y--)opt(sy,y,fy.format(y));
 [sd,sm,sy].forEach(function(x){w.appendChild(x);});
 Object.defineProperty(w,"value",{get:function(){if(!sd.value||!sm.value||!sy.value)return "";return dk(j2g(+sy.value,+sm.value,+sd.value));},set:function(v){if(!v){sd.value="";sm.value="";sy.value="";return;}var j=g2j(new Date(v+"T12:00:00"));sd.value=j[2];sm.value=j[1];sy.value=j[0];}});
 inp.parentNode.replaceChild(w,inp);return w;
}
["dd","md","lopen"].forEach(function(i){mkJ($(i));});
function nextDate(d,yr){var n=new Date();n.setHours(0,0,0,0);var t=new Date(d+"T00:00:00");if(!yr)return t;var j=g2j(new Date(d+"T12:00:00")),cy=g2j(n)[0],g=j2g(cy,j[1],j[2]);g.setHours(0,0,0,0);if(g<n){g=j2g(cy+1,j[1],j[2]);g.setHours(0,0,0,0);}return g;}
function en(s){return String(s).replace(/[۰-۹]/g,function(c){return "۰۱۲۳۴۵۶۷۸۹".indexOf(c);});}
$("setstart").onclick=function(){
 var m=meta(),o=el("div");o.id="dlg";var b=el("div","sh");b.style.cssText="border-radius:28px;max-width:400px";
 b.appendChild(el("div",null,"زمان شروع شمارش (تاریخ شمسی و ساعت)"));
 var ph=el("div"),tp=el("input");tp.type="date";tp.id="tmpd";ph.appendChild(tp);b.appendChild(ph);o.appendChild(b);document.body.appendChild(o);
 var jp=mkJ(tp);jp.value=dk(new Date(m.start));
 var d0=new Date(m.start),ti=el("input");ti.type="text";ti.style.direction="ltr";ti.value=(d0.getHours()<10?"0":"")+d0.getHours()+":"+(d0.getMinutes()<10?"0":"")+d0.getMinutes();b.appendChild(ti);
 var r=el("div","row"),ok=el("button","btn","تأیید"),no=el("button","btn g","انصراف");r.appendChild(ok);r.appendChild(no);b.appendChild(r);
 no.onclick=function(){o.remove();};
 ok.onclick=function(){var v=jp.value;if(!v){note("تاریخ رو انتخاب کن.");return;}var mt=en(ti.value).match(/^(\d{1,2}):(\d{2})$/),t=new Date(v+"T"+(mt?("0"+mt[1]).slice(-2)+":"+mt[2]:"00:00")+":00");if(isNaN(t.getTime())){note("زمان درست نیست.");return;}saveMeta({start:t.toISOString(),talkedAt:m.talkedAt,best:m.best});o.remove();};
};

// ---------- names ----------
var asked={};
function resolveNames(){
 if(!user||!user.profiles)return;
 var ids=[];[S.letters,S.mems,S.moods,S.pings].forEach(function(a){a.forEach(function(x){if(x.uid&&x.uid!==me.id&&!asked[x.uid]){asked[x.uid]=1;ids.push(x.uid);}});});
 if(!ids.length)return;
 user.profiles(ids).then(function(p){ids.forEach(function(i){if(p&&p[i]&&p[i].name)names[i]=p[i].name;});render();}).catch(function(){});
}

var cachedProf=null;try{cachedProf=JSON.parse(localStorage.getItem(KEY+"prof")||"null");}catch(e){}
function profOf(uid){var p=S.prof.filter(function(x){return x.uid===uid;})[0];if(p&&uid===me.id){try{localStorage.setItem(KEY+"prof",JSON.stringify({slot:p.slot,av:p.av||""}));}catch(e){}cachedProf={slot:p.slot,av:p.av||""};}if(!p&&uid===me.id&&cachedProf)p={uid:uid,slot:cachedProf.slot,av:cachedProf.av};return p;}
function myProf(){return profOf(me.id);}
function updateGate(){
 var g=$("gate"),ready=connected&&profLoaded,mp=myProf();
 g.hidden=!!((ready||cachedProf)&&mp&&!changing);
 if(g.hidden)return;showPick();
 $("gh").textContent=ready?(changing?"پروفایلت رو هر وقت خواستی می‌تونی عوض کنی.":"یکی رو انتخاب کن."):"در حال بررسی…";var _gh=ready?"هر نفر فقط یک بار می‌تونه انتخاب کنه و بعداً قابل تغییر نیست.":"در حال بررسی…";
 var hint="";if(ready&&me.name){var n=me.name.toLowerCase();hint=/mahdi|مهدی|مهدي/.test(n)?"mahdi":/sahar|سحر/.test(n)?"sahar":"";}
 ["mahdi","sahar"].forEach(function(k){
  var taken=S.prof.some(function(x){return x.slot===k&&x.uid!==me.id;}),b=$("g-"+k);
  b.disabled=!ready||taken||claiming;if(taken&&pickSlot===k){pickSlot="";pickAv="";}b.style.borderColor=hint===k?"var(--ac)":"";$("gs-"+k).textContent=taken?"قبلاً انتخاب شده":(hint===k?"پیشنهاد بر اساس پروفایل":"");
 });
}
async function claim(k,av){
 if(claiming)return;claiming=true;updateGate();
 try{
  if(B!==local){
   var r=await dbx.doc("locks/"+k).acquire({holder:DID,ttlMs:8000});
   if(!r.acquired){$("gm").textContent="همین الان داره انتخاب می‌شه. چند ثانیه بعد دوباره امتحان کن.";claiming=false;updateGate();return;}
   var q=await dbx.collection("profiles").where("slot","==",k).get();
   if(q.docs.some(function(d){return d.data().uid!==me.id;})){$("gm").textContent="این پروفایل قبلاً انتخاب شده.";claiming=false;updateGate();return;}
  }else if(S.prof.some(function(x){return x.slot===k&&x.uid!==me.id;})){claiming=false;updateGate();return;}
  await B.put("profiles",me.id||"me",{slot:k,uid:me.id,did:DID,av:av||"",ts:Date.now()});try{localStorage.setItem(KEY+"prof",JSON.stringify({slot:k,av:av||""}));}catch(e){}cachedProf={slot:k,av:av||""};changing=false;pickSlot="";pickAv="";
 }catch(e){$("gm").textContent="ثبت نشد. دوباره امتحان کن.";}
 claiming=false;updateGate();
}
var pickSlot="",pickAv="";
function showPick(){$("gcancel").hidden=!changing;$("gpick").hidden=!pickSlot;var g=$("agrid");g.textContent="";["mahdi","sahar"].forEach(function(k){$("g-"+k).className=k===pickSlot?"sel":"";});if(!pickSlot)return;AV[pickSlot].forEach(function(a){var b=el("button",a===pickAv?"sel":"");b.innerHTML=SVG[a];if(a===pickAv)$("gp-"+pickSlot).innerHTML=SVG[a];b.onclick=function(){pickAv=a;showPick();};g.appendChild(b);});$("gok").disabled=!pickAv||claiming;}
["mahdi","sahar"].forEach(function(k){$("g-"+k).onclick=function(){pickSlot=k;pickAv="";showPick();};});
$("gok").onclick=function(){if(pickSlot&&pickAv)claim(pickSlot,pickAv);};
$("gcancel").onclick=function(){changing=false;pickSlot="";pickAv="";updateGate();};
$("chprof").onclick=function(){var mp=myProf();changing=true;pickSlot=mp?mp.slot:"";pickAv=mp&&mp.av&&SVG[mp.av]?mp.av:"";updateGate();};

function renderDev(){var ta=$("topav");ta.textContent="";if(myProf())ta.appendChild(avEl(me.id));$("did").textContent=DID;$("role").textContent=hasAdmins()?(isAdmin()?"این دستگاه ادمین است":"این دستگاه کاربر عادی است"):"هنوز ادمینی تعیین نشده و همه دسترسی کامل دارند";}
var rq=0;function render(){if(rq)return;rq=requestAnimationFrame(function(){rq=0;doRender();});}
function doRender(){renderLetters();renderMems();renderMood();renderPing();renderChat();renderDev();updateGate();renderSet();renderUs();renderTyping();tick();resolveNames();}

// ---------- themes, nav ----------
var th=[["light","روشن"],["dark","تیره"]];
function applyTheme(t){if(t!=="dark")t="light";document.documentElement.setAttribute("data-theme",t);var b=$("themes").children;for(var i=0;i<b.length;i++)b[i].className=th[i][0]===t?"on":"";var mt=document.querySelector("meta[name=theme-color]");if(mt)mt.content=t==="dark"?"#14101b":"#faf6f8";try{localStorage.setItem(KEY+"theme",t);}catch(e){}}
th.forEach(function(t){var b=el("button",null,t[1]);b.onclick=function(){applyTheme(t[0]);};$("themes").appendChild(b);});
var t0="";try{t0=localStorage.getItem(KEY+"theme")||"";}catch(e){}if(!t0)t0=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";applyTheme(t0);
var btns=document.querySelectorAll("#nav button");
btns.forEach(function(b){b.onclick=function(){
 btns.forEach(function(x){x.classList.toggle("on",x===b);});
 document.querySelectorAll("section").forEach(function(s){s.classList.toggle("on",s.id==="s-"+b.dataset.s);});
 window.scrollTo(0,0);if(b.dataset.s==="chat"){unread=0;renderChat();var cl=$("chatlog");cl.scrollTop=cl.scrollHeight;}
};});
$("today").textContent=jf.format(new Date());

// ---------- start ----------
setSync("در حال اتصال…",false);
async function fbInit(){
 var cfg=window.FB_CONFIG;if(!cfg||!cfg.apiKey)return;
 var u="https://www.gstatic.com/firebasejs/10.12.2/";
 var L=await Promise.all([import(u+"firebase-app.js"),import(u+"firebase-auth.js"),import(u+"firebase-firestore.js")]),A=L[0],H=L[1],F=L[2];
 var app=A.initializeApp(cfg),au=H.getAuth(app),fs;
 try{fs=F.initializeFirestore(app,{experimentalForceLongPolling:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});}catch(e){fs=F.getFirestore(app);}
 await au.authStateReady();if(!au.currentUser)await H.signInAnonymously(au);
 me={id:au.currentUser.uid,name:""};canWrite=true;
 dbx={doc:function(){return{acquire:function(){return Promise.resolve({acquired:true});}};},collection:function(c){return{where:function(f,o,v){return{get:function(){return F.getDocs(F.query(F.collection(fs,c),F.where(f,o,v)));}};}};}};
 B=wrapB({put:function(c,id,d){return F.setDoc(F.doc(fs,c,id),d);},del:function(c,id){return F.deleteDoc(F.doc(fs,c,id));},
  sub:function(c,cb){var q=F.collection(fs,c);if(c==="chat")q=F.query(q,F.orderBy("ts","desc"),F.limit(300));return F.onSnapshot(q,function(s){cb(s.docs.map(function(x){var o=Object.assign({},x.data());o.id=x.id;return o;}),s.metadata.fromCache);},function(){snapErr=true;updConn();});}});
 first={};profLoaded=false;wire();
}
var dotN=0,T0=Date.now(),pend=0,pendT=0,snapErr=false,tb=document.querySelector(".top b"),tn=tb.lastChild;
function updConn(){var bad=!navigator.onLine||(!connected&&Date.now()-T0>1500)||(pend>0&&Date.now()-pendT>2500)||snapErr;tn.nodeValue=bad?"در حال اتصال"+".".repeat(dotN):"مهدی و سحر";tb.classList.toggle("spin",bad);}
function wrapB(b){function t(f){return function(){pend++;if(!pendT)pendT=Date.now();var r=f.apply(null,arguments);return Promise.resolve(r).then(function(x){pend--;if(!pend)pendT=0;updConn();return x;},function(e){pend--;if(!pend)pendT=0;updConn();throw e;});};}return{put:t(b.put),del:t(b.del),sub:b.sub};}
var hidAt=0;document.addEventListener("visibilitychange",function(){if(document.hidden)hidAt=Date.now();else if(B!==local&&hidAt&&Date.now()-hidAt>8000){first={};wire();}});addEventListener("online",function(){if(B!==local){first={};wire();}});
setInterval(updConn,1000);setInterval(function(){dotN=(dotN+1)%4;if(tb.classList.contains("spin"))tn.nodeValue="در حال اتصال"+".".repeat(dotN);var sy=$("sync");if(sy.classList.contains("on"))sy.textContent="در حال اتصال"+".".repeat(dotN);},400);addEventListener("online",updConn);addEventListener("offline",updConn);updConn();
var lg=$("logo");function noLogo(){if(lg.parentNode){lg.remove();tb.querySelector("svg").style.display="block";}}lg.onerror=noLogo;if(lg.complete&&!lg.naturalWidth)noLogo();
var rfb=el("button","btn g","رفرش سریع برنامه");rfb.onclick=async function(){try{if(navigator.serviceWorker){var rs=await navigator.serviceWorker.getRegistrations();for(var i=0;i<rs.length;i++)await rs[i].update();}if(window.caches){var ks=await caches.keys();await Promise.all(ks.map(function(k){return caches.delete(k);}));}}catch(e){}location.reload();};$("setapp").appendChild(rfb);
$("setstart").textContent="تغییر تاریخ و ساعت آخرین صحبت";$("since").style.cursor="pointer";$("since").onclick=function(){$("setstart").click();};
var IC={home:'<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',letters:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',mem:'<circle cx="12" cy="12" r="3"/><path d="M12 3c2 3 2 6 0 6s-2-3 0-6zm0 18c-2-3-2-6 0-6s2 3 0 6zM3 12c3-2 6-2 6 0s-3 2-6 0zm18 0c-3 2-6 2-6 0s3-2 6 0z"/>',mood:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',us:'<path d="M12 20.5C6 16.5 3 13 3 9.5 3 7 5 5 7.4 5c1.8 0 3.3.9 4.6 2.7C13.3 5.9 14.8 5 16.6 5 19 5 21 7 21 9.5c0 3.5-3 7-9 11z"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'};
function ico(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+IC[n]+'</svg>';}
document.querySelectorAll("#nav button").forEach(function(b){var i=b.querySelector("i");if(i&&IC[b.dataset.s])i.innerHTML=ico(b.dataset.s);});
$("gear").innerHTML=ico("gear");$("mbtn").innerHTML=ico("music");
wire();doRender();

(async function(){
 try{await fbInit();}catch(e){}
 finally{connected=true;if(B===local)setSync("در حال اتصال…",false);render();}
})();
})();
