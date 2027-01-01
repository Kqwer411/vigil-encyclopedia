/* 守灵夜百科搜索：联想下拉、Enter 与搜索图标均可达条目或全文搜索 */
const BASE=(document.body&&document.body.dataset.base)||'';
const LANG=(document.body&&document.body.dataset.lang)||'zh';
const WIKI=LANG=='en'?'en/wiki/':'wiki/';
(function(){
"use strict";
var inp=document.getElementById('q'),sg=document.getElementById('suggest');
if(!inp||!sg)return;
var EN=LANG=='en';
/* 搜索小图标：页面未带时补上，保证全站一致 */
var btn=document.querySelector('.search-btn');
if(!btn){
 btn=document.createElement('button');btn.className='search-btn';btn.type='button';
 btn.setAttribute('aria-label',EN?'Search':'搜索');btn.title=EN?'Search':'搜索';
 btn.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><line x1="15.5" y1="15.5" x2="21" y2="21"/></svg>';
 inp.after(btn);
}
inp.setAttribute('role','combobox');inp.setAttribute('aria-expanded','false');
inp.setAttribute('aria-controls','suggest');inp.setAttribute('aria-autocomplete','list');
sg.setAttribute('role','listbox');
var idxPromise=null,hits=[],active=-1,timer=null,composing=false;
function loadIdx(){
 if(idxPromise)return idxPromise;
 /* 轻量联想索引（标题/分类/摘要）；失败时回退全文索引 */
 idxPromise=fetch(BASE+(EN?'en-search-suggest.json':'search-suggest.json'))
  .then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})
  .catch(function(){return fetch(BASE+(EN?'en-search-index.json':'search-index.json')).then(function(r){return r.json()})});
 return idxPromise;
}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function articleUrl(t){return BASE+WIKI+encodeURIComponent(t)+'/'}
function searchUrl(v){return BASE+WIKI+'Special_Search/?q='+encodeURIComponent(v)}
function rank(idx,v){
 var q=v.toLowerCase(),scored=[];
 for(var i=0;i<idx.length;i++){
  var e=idx[i],t=e.t.toLowerCase(),sc=0;
  if(t===q)sc=100;else if(t.indexOf(q)===0)sc=80;else if(t.indexOf(q)>=0)sc=60;
  else if(e.c&&e.c.toLowerCase().indexOf(q)>=0)sc=30;
  else if(e.s&&e.s.toLowerCase().indexOf(q)>=0)sc=10;
  if(sc)scored.push({e:e,sc:sc});
 }
 scored.sort(function(a,b){return b.sc-a.sc||a.e.t.length-b.e.t.length});
 return scored.slice(0,10).map(function(x){return x.e});
}
function close(){sg.style.display='none';inp.setAttribute('aria-expanded','false');active=-1}
function render(v){
 var html=hits.map(function(e,i){
  return '<a role="option" id="sg-'+i+'" href="'+articleUrl(e.t)+'"'+(i===active?' class="active"':'')+'>'
   +esc(e.t)+(e.c?'<span class="sg-cat">'+esc(e.c)+'</span>':'')+'</a>';
 }).join('');
 html+='<a role="option" class="sg-full'+(active===hits.length?' active':'')+'" href="'+searchUrl(v)+'">'
  +(EN?'Search for “':'搜索“')+esc(v)+'”</a>';
 sg.innerHTML=html;sg.style.display='block';inp.setAttribute('aria-expanded','true');
}
function suggest(){
 var v=inp.value.trim();
 if(!v){close();return}
 loadIdx().then(function(idx){
  if(inp.value.trim()!==v)return;
  hits=rank(idx,v);active=-1;render(v);
 }).catch(function(){hits=[];active=-1;render(v)});
}
function go(){
 var v=inp.value.trim();
 if(!v){inp.focus();return}
 if(active>=0&&active<hits.length){location.href=articleUrl(hits[active].t);return}
 if(active===hits.length){location.href=searchUrl(v);return}
 loadIdx().then(function(idx){
  var exact=null;
  for(var i=0;i<idx.length;i++)if(idx[i].t===v){exact=idx[i];break}
  location.href=exact?articleUrl(v):searchUrl(v);
 }).catch(function(){location.href=searchUrl(v)});
}
inp.addEventListener('focus',function(){loadIdx();if(inp.value.trim())suggest()});
inp.addEventListener('compositionstart',function(){composing=true});
inp.addEventListener('compositionend',function(){composing=false;suggest()});
inp.addEventListener('input',function(){
 if(composing)return;
 clearTimeout(timer);timer=setTimeout(suggest,90);
});
inp.addEventListener('keydown',function(e){
 if(e.isComposing||composing)return;
 if(e.key==='Enter'){e.preventDefault();go()}
 else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  if(sg.style.display!=='block')return;
  e.preventDefault();
  var n=hits.length+1;
  active=e.key==='ArrowDown'?(active+1)%n:(active-1+n)%n;
  render(inp.value.trim());
 }else if(e.key==='Escape'){close()}
});
btn.addEventListener('click',function(){go()});
document.addEventListener('click',function(e){if(!e.target.closest('.search'))close()});
})();

/* 守灵夜百科账号系统：顶栏入口、登录/创建账号/个人页面、登录后栏目铅笔编辑 */
(function(){
"use strict";
var EN=(typeof LANG!=="undefined"&&LANG==="en");
var T=EN?{create:"Create account",login:"Log in",logout:"Log out",mypage:"User page",talk:"Talk",contrib:"Contributions",prefs:"Preferences",editsec:"Edit this section",edit:"Edit",read:"Read",history:"View history",article:"Article",discussion:"Discussion",draftSaved:"Draft saved. It will appear after review.",saveDraft:"Save draft",cancel:"Cancel",summary:"Edit summary",editing:"Editing",badLogin:"Incorrect username or password entered. Please try again.",welcome:"Welcome, ",roleEditor:"Editor",roleUser:"Registered user",needLogin:"You must log in to view this page.",goLogin:"Log in",drafts:"My drafts",noDrafts:"No drafts yet. Open any article and use the pencil icon beside a section heading.",since:"Account created",loggedInAs:"Logged in as",role:"User group",nameTaken:"That username is already taken.",pwShort:"Password must be at least 6 characters.",pwMismatch:"Passwords do not match.",nameEmpty:"Enter a username."}
:{create:"创建账号",login:"登录",logout:"退出",mypage:"个人页面",talk:"讨论",contrib:"贡献",prefs:"偏好设置",editsec:"编辑本节",edit:"编辑",read:"阅读",history:"查看历史",article:"条目",discussion:"讨论",draftSaved:"草稿已保存，待审核后显示。",saveDraft:"保存草稿",cancel:"取消",summary:"编辑摘要",editing:"正在编辑",badLogin:"您输入的用户名或密码不正确，请重试。",welcome:"欢迎，",roleEditor:"编者",roleUser:"注册用户",needLogin:"您必须登录才能查看此页面。",goLogin:"登录",drafts:"我的草稿",noDrafts:"尚无草稿。打开任意条目，点击栏目旁的铅笔图标即可编辑。",since:"账号创建于",loggedInAs:"当前登录",role:"用户组",nameTaken:"该用户名已被使用。",pwShort:"密码至少需要 6 个字符。",pwMismatch:"两次输入的密码不一致。",nameEmpty:"请输入用户名。"};
/* 站内发放的编者账号（仅存哈希）：夜巡编辑 */
var SEEDED={"夜巡编辑":{h:"2e2c726196c7d1e55e2be593d21b29b51fe172257d4b79e62eef78f936aec2b7",role:"editor",since:"2026-12-26"}};
function ls(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function session(){return ls("vigil-user",null)}
async function hash(s){var b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0")}).join("")}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function url(page){return BASE+WIKI+page+"/"}
/* 顶栏右上角：未登录 创建账号/登录；已登录 用户名菜单 */
function topbar(){
 var head=document.querySelector("header.top");if(!head)return;
 var nav=document.createElement("nav");nav.className="userbox";var u=session();
 if(u){
  nav.innerHTML='<a class="ub-name" href="'+url("Special_MyPage")+'">'+esc(u.name)+'</a>'
   +'<a href="'+url("Special_MyPage")+'#talk">'+T.talk+'</a>'
   +'<a href="'+url("Special_MyPage")+'#drafts">'+T.contrib+'</a>'
   +'<a href="'+url("Special_MyPage")+'#prefs">'+T.prefs+'</a>'
   +'<a href="#" id="ub-logout">'+T.logout+'</a>';
 }else{
  nav.innerHTML='<a href="'+url("Special_CreateAccount")+'">'+T.create+'</a>'
   +'<a href="'+url("Special_UserLogin")+'?returnto='+encodeURIComponent(location.pathname)+'">'+T.login+'</a>';
 }
 head.appendChild(nav);
 var lo=document.getElementById("ub-logout");
 if(lo)lo.addEventListener("click",function(e){e.preventDefault();try{localStorage.removeItem("vigil-user")}catch(x){}location.href=BASE+(EN?"en/":"")});
}
/* 登录后：条目页签 + 各栏目铅笔 */
function sectionText(h){var out=[],n=h.nextElementSibling;while(n&&!/^H[23]$/.test(n.tagName)){out.push(n.innerText||"");n=n.nextElementSibling}return out.join("\n\n").trim()}
function toast(msg){var d=document.createElement("div");d.className="vigil-toast";d.textContent=msg;document.body.appendChild(d);setTimeout(function(){d.classList.add("show")},10);setTimeout(function(){d.remove()},3600)}
function openEditor(title,text){
 var old=document.querySelector(".edit-overlay");if(old)old.remove();
 var ov=document.createElement("div");ov.className="edit-overlay";
 ov.innerHTML='<div class="edit-box" role="dialog" aria-label="'+esc(T.editing)+'">'
  +'<div class="edit-head"><span>'+esc(T.editing)+'：'+esc(title)+'</span><button class="edit-x" aria-label="'+esc(T.cancel)+'">×</button></div>'
  +'<textarea class="edit-area" rows="14"></textarea>'
  +'<input class="edit-summary" type="text" placeholder="'+esc(T.summary)+'">'
  +'<div class="edit-actions"><button class="btn-primary edit-save">'+esc(T.saveDraft)+'</button><button class="btn-plain edit-cancel">'+esc(T.cancel)+'</button></div></div>';
 document.body.appendChild(ov);
 var ta=ov.querySelector(".edit-area");ta.value=text;ta.focus();
 function close(){ov.remove()}
 ov.querySelector(".edit-x").onclick=close;ov.querySelector(".edit-cancel").onclick=close;
 ov.addEventListener("click",function(e){if(e.target===ov)close()});
 ov.querySelector(".edit-save").onclick=function(){
  var drafts=ls("vigil-drafts",{});var key=location.pathname+"#"+title;
  drafts[key]={page:document.title.replace(/ - .*$/,""),section:title,text:ta.value,summary:ov.querySelector(".edit-summary").value,at:new Date().toISOString(),by:(session()||{}).name||""};
  set("vigil-drafts",drafts);close();toast(T.draftSaved);markPencils();
 };
}
function markPencils(){
 var drafts=ls("vigil-drafts",{});
 document.querySelectorAll(".edit-pencil").forEach(function(b){
  var key=location.pathname+"#"+b.dataset.section;
  b.classList.toggle("has-draft",!!drafts[key]);
 });
}
function articleTools(){
 var u=session();
 var main=document.querySelector("main");if(!main)return;
 var path=decodeURIComponent(location.pathname);
 if(!/\/wiki\//.test(path))return;
 if(/Special_|Category_/.test(path))return;
 var h1=main.querySelector("h1");if(!h1)return;
 var tabs=document.createElement("div");tabs.className="page-tabs";
 tabs.innerHTML='<span class="tab active">'+T.article+'</span><a class="tab new" href="#" id="tab-talk">'+T.discussion+'</a>'
  +'<span class="tabs-right"><span class="tab active">'+T.read+'</span><a class="tab" href="#" id="tab-edit">'+T.edit+'</a><a class="tab" href="#" id="tab-history">'+T.history+'</a></span>';
 var sub=main.querySelector(".sub");
 if(sub)sub.after(tabs);else h1.after(tabs);
 function panel(kind){
  var old=main.querySelector(".talk-panel");if(old){old.remove();return}
  var d=document.createElement("div");d.className="talk-panel";
  var title=h1.innerText.trim();
  var m=document.body.innerText.match(/最后修订于(\d+年\d+月\d+日)/);
  if(kind==="talk"){
   var traces={"圣殿机构":"<p><b>用户ID 1007</b>：这一条的来源我核了三遍，第三遍对不上。先别改，我去问记录员。</p><p class=\"muted\">2026年12月17日 02:31</p><p><b>用户ID 1007</b>：排班表我更新了。2049这周三夜班，谁跟他换一下？</p><p class=\"muted\">2026年12月18日 03:04</p><p><b>用户ID 2049</b>：换不了，我周三有课。阵图那条的出处我补在草稿里了，麻烦1007看一眼。</p><p class=\"muted\">2026年12月18日 03:07</p><p><b>用户ID 1007</b>：下周排班发群里了，夜宵还是那家。</p><p class=\"muted\">2026年12月25日 23:12</p>","魔法史":"<p><b>用户ID 1007</b>：近代那一段年份对不上，十一年的引用都指向同一本书。先标存疑。</p><p class=\"muted\">2026年12月16日 01:58</p>","太籁语":"<p><b>用户ID 2049</b>：读音表第三行我校过了，声母韵母拆开是对的。</p><p class=\"muted\">2026年12月15日 23:41</p>","咒语":"<p><b>用户ID 1007</b>：网络咒语那节引用太少，先留着，别删。</p><p class=\"muted\">2026年12月17日 00:22</p><p><b>用户ID 2049</b>：仪式那节我认领了，阵图也归我。别的我看不懂。</p><p class=\"muted\">2026年12月16日 22:40</p>"};
   d.innerHTML="<h2>"+esc(T.discussion)+"："+esc(title)+"</h2>"+(traces[title]||("<p>"+(EN?"There is no discussion on this page yet.":"本页面尚无讨论。")+"</p>"))+"<p>"+(u?"":'<a href="'+url("Special_UserLogin")+'">'+T.login+"</a>")+"</p>";
  }else{
   d.innerHTML="<h2>"+esc(T.history)+"："+esc(title)+"</h2><ul><li>2026年12月18日 03:07 · <b>用户ID 2049</b> · 小编辑（摘要：校对）</li><li>2026年12月18日 02:59 · <b>用户ID 1007</b> · 回退一处无来源增补</li><li>2026年12月17日 02:31 · <b>用户ID 1007</b> · 增补来源</li><li>"+(m?esc(m[1]):"")+" · 守夜人 · 模板维护</li></ul>";
  }
  tabs.after(d);d.scrollIntoView({behavior:"smooth",block:"nearest"});
 }
 document.getElementById("tab-talk").addEventListener("click",function(e){e.preventDefault();panel("talk")});
 document.getElementById("tab-history").addEventListener("click",function(e){e.preventDefault();panel("history")});
 document.getElementById("tab-edit").addEventListener("click",function(e){
  e.preventDefault();
  if(!u){location.href=url("Special_UserLogin")+"?returnto="+encodeURIComponent(location.pathname);return}
  var body=main.querySelector(".article-body")||main;
  var lead=[],n=body.firstElementChild;
  while(n&&n.tagName!=="H2"){if(n.tagName==="P")lead.push(n.innerText);n=n.nextElementSibling}
  openEditor(h1.innerText.trim(),lead.join("\n\n"));
 });
 if(u)main.querySelectorAll(".article-body h2,.article-body h3").forEach(function(h){
  var title=h.innerText.replace(/^\d+(\.\d+)?\s*/,"").trim();
  var b=document.createElement("button");b.className="edit-pencil";b.dataset.section=title;
  b.title=T.editsec;b.setAttribute("aria-label",T.editsec+"："+title);b.innerHTML="✎";
  b.addEventListener("click",function(){openEditor(title,sectionText(h))});
  h.appendChild(b);
 });
 markPencils();
}
/* 登录页 */
function loginPage(){
 var f=document.getElementById("login-form");if(!f)return;
 f.addEventListener("submit",async function(e){
  e.preventDefault();
  var name=f.username.value.trim(),pw=f.password.value,err=document.getElementById("login-error");
  var h=await hash(name+":"+pw);
  var seeded=SEEDED[name],accounts=ls("vigil-accounts",{}),acc=accounts[name];
  var ok=null;
  if(seeded&&seeded.h===h)ok={name:name,role:seeded.role,since:seeded.since};
  else if(acc&&acc.h===h)ok={name:name,role:"user",since:acc.since};
  if(!ok){err.textContent=T.badLogin;err.style.display="block";return}
  set("vigil-user",ok);
  var rt=new URLSearchParams(location.search).get("returnto");
  location.href=(rt&&rt.charAt(0)==="/"&&rt.indexOf("//")!==0)?rt:(BASE+(EN?"en/":""));
 });
}
/* 创建账号页 */
function createPage(){
 var f=document.getElementById("create-form");if(!f)return;
 f.addEventListener("submit",async function(e){
  e.preventDefault();
  var name=f.username.value.trim(),pw=f.password.value,pw2=f.password2.value,err=document.getElementById("create-error");
  function fail(m){err.textContent=m;err.style.display="block"}
  if(!name)return fail(T.nameEmpty);
  if(SEEDED[name]||ls("vigil-accounts",{})[name])return fail(T.nameTaken);
  if(pw.length<6)return fail(T.pwShort);
  if(pw!==pw2)return fail(T.pwMismatch);
  var accounts=ls("vigil-accounts",{});
  var since=new Date().toISOString().slice(0,10);
  accounts[name]={h:await hash(name+":"+pw),since:since};set("vigil-accounts",accounts);
  set("vigil-user",{name:name,role:"user",since:since});
  location.href=url("Special_MyPage");
 });
}
/* 个人页面 */
function myPage(){
 var box=document.getElementById("mypage");if(!box)return;
 var u=session();
 if(!u){box.innerHTML='<p>'+T.needLogin+'</p><p><a href="'+url("Special_UserLogin")+'">'+T.goLogin+'</a></p>';return}
 var drafts=ls("vigil-drafts",{}),keys=Object.keys(drafts).filter(function(k){return drafts[k].by===u.name});
 var list=keys.length?'<ul>'+keys.map(function(k){var d=drafts[k];return '<li><b>'+esc(d.page)+'</b> · '+esc(d.section)+(d.summary?'（'+esc(d.summary)+'）':'')+' <span class="muted">'+esc(d.at.slice(0,10))+'</span></li>'}).join("")+'</ul>':'<p>'+T.noDrafts+'</p>';
 box.innerHTML='<p>'+T.welcome+'<b>'+esc(u.name)+'</b></p>'
  +'<table class="wikitable"><tr><th>'+T.loggedInAs+'</th><td>'+esc(u.name)+'</td></tr>'
  +'<tr><th>'+T.role+'</th><td>'+(u.role==="editor"?T.roleEditor:T.roleUser)+'</td></tr>'
  +'<tr><th>'+T.since+'</th><td>'+esc(u.since||"")+'</td></tr></table>'
  +'<h2 id="drafts">'+T.drafts+'</h2>'+list
  +'<h2 id="talk">'+T.talk+'</h2><p class="muted">—</p>'
  +'<h2 id="prefs">'+T.prefs+'</h2><p class="muted">—</p>';
}
function themeToggle(){
 var head=document.querySelector("header.top");if(!head)return;
 var b=document.createElement("button");b.className="theme-toggle";b.type="button";
 function label(){b.textContent=document.documentElement.dataset.theme==="dark"?(EN?"Light":"日间"):(EN?"Dark":"夜间")}
 label();
 b.addEventListener("click",function(){
  var dark=document.documentElement.dataset.theme!=="dark";
  if(dark)document.documentElement.dataset.theme="dark";else delete document.documentElement.dataset.theme;
  try{localStorage.setItem("vigil-theme",dark?"dark":"light")}catch(e){}
  label();
 });
 head.appendChild(b);
}
function tocCollapse(){
 var toc=document.getElementById("toc");if(!toc)return;
 var head=toc.querySelector("b");
 var label=head?head.textContent.trim():(EN?"Contents":"目录");
 var backdrop=document.createElement("div");backdrop.className="toc-backdrop";
 document.body.appendChild(backdrop);
 var close=document.createElement("button");close.className="toc-close";close.type="button";
 close.setAttribute("aria-label",EN?"Close":"关闭");close.textContent="\u00d7";
 toc.appendChild(close);
 function setOpen(open){
  document.body.classList.toggle("toc-open",open);
  var btn=document.querySelector(".toc-btn");
  if(btn)btn.setAttribute("aria-expanded",open?"true":"false");
 }
 close.onclick=function(){setOpen(false)};
 backdrop.onclick=function(){setOpen(false)};
 toc.addEventListener("click",function(e){if(e.target.closest("a"))setOpen(false)});
 document.addEventListener("keydown",function(e){if(e.key==="Escape")setOpen(false)});
 var h1=document.querySelector("main h1");
 if(h1&&!document.querySelector(".toc-btn")){
  var btn=document.createElement("button");btn.className="toc-btn";btn.type="button";
  btn.setAttribute("aria-label",label);btn.title=label;btn.setAttribute("aria-expanded","false");
  btn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>';
  btn.onclick=function(){setOpen(!document.body.classList.contains("toc-open"))};
  h1.prepend(btn);
 }
}
function infoboxPlace(){
 var body=document.querySelector(".article-body");if(!body)return;
 var box=body.querySelector(":scope > .infobox");if(!box)return;
 var firstP=body.querySelector(":scope > p");
 function place(){
  if(window.innerWidth<=1024&&firstP&&box.previousElementSibling!==firstP)firstP.after(box);
  else if(window.innerWidth>1024&&body.firstElementChild!==box)body.prepend(box);
 }
 place();
 window.addEventListener("resize",place);
}
themeToggle();tocCollapse();infoboxPlace();
topbar();articleTools();loginPage();createPage();myPage();
})();

/* 条目页尾（2026-12-31 克制版）：外部链接只给真有对应站的条目；
   书目类只显示正文真有的，不再通用注入；
   通用导航模板已删。 */
(function(){
"use strict";
var BASE=(document.body&&document.body.dataset.base)||'';
var LANG=(document.body&&document.body.dataset.lang)||'zh';
if(LANG=='en')return;
var path=location.pathname;
var isEntry=/\/wiki\//.test(path)&&!/Special_|Category_/.test(decodeURIComponent(path));
function a(href,text){return '<a href="'+href+'">'+text+'</a>'}
var main=document.querySelector('main');
var cat=document.querySelector('.catline');
/* 参考文献列表样式（正文真有才生效） */
document.querySelectorAll('main h2').forEach(function(h){
 if(h.textContent.trim()=='参考文献'){var n=h.nextElementSibling;if(n&&n.tagName=='OL')n.className='reflist'}
});
if(isEntry&&main&&cat&&!document.querySelector('.extlinks')){
 var h1=document.querySelector('main h1');
 var title=h1?h1.textContent.trim():'';
 var EXT={
  '太初经':[BASE+'bajia/','玄典电子化计划','太初经原文与译注'],
  '清墟象数':[BASE+'bajia/','玄典电子化计划','清墟象数三卷原文与译注'],
  '八大家':[BASE+'bajia/','玄典电子化计划','八大家经传原文与译注'],
  '玄典电子化计划':[BASE+'bajia/','玄典电子化计划','经传原文检索'],
  '清心本经':[BASE+'canon/','清心本经','中文、英文、斋语三版经文'],
  '古约':[BASE+'canon/','清心本经','古约经文，中文、英文、斋语三版'],
  '新编':[BASE+'canon/','清心本经','新编经文，中文、英文、斋语三版'],
  '清墟经':[BASE+'qingxu/','清墟经','原文、译文与历代批注']
 };
 var hit=EXT[title];
 if(hit){
  var ext=document.createElement('div');ext.className='extlinks';
  ext.innerHTML='<h2>外部链接</h2><ul><li>'+a(hit[0],hit[1])+'，'+hit[2]+'</li></ul>';
  cat.before(ext);
 }
}
var foot=document.querySelector('footer');
if(foot&&!foot.dataset.full){
 foot.dataset.full='1';
 var rev=foot.textContent.trim();
 var W2=BASE+'wiki/';
 function F(name,label){return a(W2+'Special_'+encodeURIComponent(name)+'/',label||name)}
 foot.innerHTML='<p>'+rev+'</p>'
 +'<p>本站的全部文字除另有注明外，采用署名—相同方式共享授权；引用本站条目时请注明出处。图片与经传原文的权利归各自编者所有。</p>'
 +'<p class="footlinks">'+F('隐私政策')+' '+F('关于')+' '+F('免责声明')+' '+F('联系我们')+' '+F('行为准则')+' '+F('开发者')+' '+F('统计')+' '+F('Cookie声明')+' '+a(BASE,'移动版视图')+'</p>'
 +'<p class="footbadges"><span class="badge">守灵夜百科<br><small>VIGIL ENCYCLOPEDIA</small></span><span class="badge">玄典电子化计划<br><small>CLASSICS ONLINE</small></span></p>';
}
})();

/* 语言切换（2026-12-30）：仿维基，标题最右边语言按钮；无其他语言版不显示按钮 */
(function(){
"use strict";
var sel=document.querySelector("header.top select");
var h1=document.querySelector("main h1");
if(!sel||!h1)return;
var cur=(document.body&&document.body.dataset.lang)||"zh";
var opts=[].slice.call(sel.options).map(function(o){
 return {label:o.textContent.trim(),value:o.getAttribute("value")||"",selected:o.selected};
});
var other=opts.filter(function(o){return !o.selected})[0]||{};
var supported=other.value&&other.value!=="#"&&other.value!=="en"&&other.value!=="zh";
var curLabel=cur==="en"?"English":"中文";
var otherLabel=cur==="en"?"中文":"English";
sel.remove();
if(!supported)return;
var wrap=document.createElement("span");wrap.className="lang-wrap";
var btn=document.createElement("button");btn.className="lang-btn";btn.type="button";
btn.setAttribute("aria-haspopup","menu");btn.setAttribute("aria-expanded","false");
btn.title=cur==="en"?"Languages":"语言";
btn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9z"/></svg><span>'+curLabel+'</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';
var menu=document.createElement("span");menu.className="lang-menu";menu.setAttribute("role","menu");menu.hidden=true;
var curItem=document.createElement("span");curItem.className="lang-item lang-cur";
curItem.innerHTML='<span class="lang-check">✓</span>'+curLabel;
menu.appendChild(curItem);
var otherItem=document.createElement("a");otherItem.className="lang-item";otherItem.href=other.value;
otherItem.innerHTML='<span class="lang-check"></span>'+otherLabel;
menu.appendChild(otherItem);
wrap.appendChild(btn);wrap.appendChild(menu);
h1.classList.add("has-lang");h1.appendChild(wrap);
function close(){menu.hidden=true;btn.setAttribute("aria-expanded","false");}
btn.onclick=function(e){e.stopPropagation();var open=menu.hidden;menu.hidden=!open;btn.setAttribute("aria-expanded",open?"true":"false");};
document.addEventListener("click",function(e){if(!wrap.contains(e.target))close();});
document.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
})();

/* 站内私信（2026-12-31）：联系我们页留账号，登录后可私信。
   CONTACT_ACCOUNT 为可配置占位：账号留谁待 Xian 定，改 name/seed 即可，不写死剧情。 */
(function(){
"use strict";
if((document.body.dataset.lang||'zh')=='en')return;
var CONTACT_ACCOUNT={name:"admin",role:"编者",lastActive:"",seed:[
 {from:"them",text:"条目讹误请附出处一并说明。",at:"2026-12-18 03:12"},
 {from:"them",text:"草稿我看了。出处那行，先别往条目里填。",at:"2026-12-18 03:12"}
]};
var BASE=(document.body&&document.body.dataset.base)||'';
function ls(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var user=ls("vigil-user",null);
var contactUrl=BASE+'wiki/Special_'+encodeURIComponent('联系我们')+'/#pm';
/* 顶栏：登录后加私信入口 */
if(user){var ub=document.querySelector('.userbox');if(ub){var a=document.createElement('a');a.href=contactUrl;a.textContent='私信';ub.insertBefore(a,ub.lastElementChild);}}
var isContact=/Special_/.test(decodeURIComponent(location.pathname))&&decodeURIComponent(location.pathname).indexOf('联系我们')>-1;
if(!isContact)return;
var main=document.querySelector('main');if(!main)return;
var sec=document.createElement('section');sec.id='pm';sec.className='pm-sec';
if(!user){
 sec.innerHTML='<h2>站内私信</h2><p>维护者账号：<b>'+esc(CONTACT_ACCOUNT.name)+'</b>（'+esc(CONTACT_ACCOUNT.role)+'）。登录后可通过站内私信联系。</p>'
  +'<p><a href="'+BASE+'wiki/Special_UserLogin/?returnto='+encodeURIComponent(location.pathname+'#pm')+'">登录</a> · <a href="'+BASE+'wiki/Special_CreateAccount/">创建账号</a></p>';
 main.appendChild(sec);return;
}
var key='vigil-pm-'+user.name+'-'+CONTACT_ACCOUNT.name;
var hist=ls(key,null);
if(!hist){hist=CONTACT_ACCOUNT.seed.slice();set(key,hist);}
sec.innerHTML='<h2>站内私信</h2>'
 +'<div class="pm-box"><div class="pm-head"><span class="pm-avatar">'+esc(CONTACT_ACCOUNT.name.charAt(0))+'</span><span><b>'+esc(CONTACT_ACCOUNT.name)+'</b><small>'+esc(CONTACT_ACCOUNT.role)+(CONTACT_ACCOUNT.lastActive?' · 最后活跃 '+esc(CONTACT_ACCOUNT.lastActive):'')+'</small></span></div>'
 +'<div class="pm-log" role="log" aria-label="与'+esc(CONTACT_ACCOUNT.name)+'的聊天记录"></div>'
 +'<div class="pm-choices"><button type="button" data-q="阵图那条的出处，找到了吗。">阵图那条的出处，找到了吗。</button> <button type="button" data-q="2049 还在排班吗。">2049 还在排班吗。</button> <button type="button" data-q="留言区那串数字是什么。">留言区那串数字是什么。</button></div></div>';
main.appendChild(sec);
var log=sec.querySelector('.pm-log');
function render(){
 log.innerHTML=hist.map(function(m){
  return '<div class="pm-msg '+(m.from==='me'?'me':'them')+'"><div class="pm-bubble">'+esc(m.text).replace(/(archive\/?)/g,'<a href="'+BASE+'archive/">$1</a>').replace(/\n/g,'<br>')+'</div>'
   +(m.at?'<div class="pm-at">'+esc(m.at)+'</div>':'')+'</div>';
 }).join('')||'<p class="muted">暂无聊天记录。</p>';
 log.scrollTop=log.scrollHeight;
}
render();
sec.querySelectorAll('.pm-choices button').forEach(function(b){b.onclick=function(){
 var text=b.dataset.q;
 var now=new Date(),pad=function(n){return String(n).padStart(2,'0')};
 hist.push({from:'me',text:text,at:now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate())+' '+pad(now.getHours())+':'+pad(now.getMinutes())});
 set(key,hist);render();
 if(!hist.some(function(m){return m.from==='them'&&m.text.indexOf('档号')>-1})){
  setTimeout(function(){hist.push({from:'them',text:'你搜过他名字吗。\n内部版不在这边搜。名字后面跟档号，档号是他最后编辑的时间。',at:''});set(key,hist);render();},1600);
 }
};});
if(location.hash==='#pm')sec.scrollIntoView();
})();

/* 开发者页（2026-12-31）：首次打开短暂显示团队，随后诡异抖闪抹掉，只剩正在维护；之后再进也只维护。 */
(function(){
var path='';try{path=decodeURIComponent(location.pathname)}catch(e){path=location.pathname}
if(path.indexOf('Special_开发者')<0)return;
var main=document.querySelector('main');if(!main)return;
var KEY='vigil-dev-seen-v2';
function maintenance(){
 main.innerHTML='<h1>开发者</h1><p>本页正在维护。</p><p class="muted">维护期间暂不开放。</p>';
}
var seen=false;try{seen=!!localStorage.getItem(KEY)}catch(e){}
if(seen){maintenance();return}
var st=document.createElement('style');
st.textContent='@keyframes vigil-glitch{0%{transform:translate(0)}15%{transform:translate(-6px,2px) skewX(-2deg);filter:invert(.85)}30%{transform:translate(5px,-3px);opacity:.25}45%{transform:translate(-3px,0);filter:contrast(2)}60%{transform:translate(7px,3px) skewX(3deg);opacity:.6}75%{transform:translate(-5px,-2px);filter:invert(.4)}100%{transform:translate(0);opacity:0}}'
 +'.vigil-glitching{animation:vigil-glitch .65s steps(2,end) forwards}'
 +'.dev-team{border-collapse:collapse;margin:1em 0}.dev-team th,.dev-team td{border:1px solid #a2a9b1;padding:.45em .8em;text-align:left}.dev-team th{background:rgba(127,127,127,.12)}';
document.head.appendChild(st);
main.innerHTML='<h1>开发者</h1><p>守灵夜百科由以下维护团队负责。本站为静态站点，条目以统一模板生成。</p>'
 +'<table class="dev-team"><tr><th>账号</th><th>分工</th><th>说明</th></tr>'
 +'<tr><td>夜巡编辑</td><td>站长 · 条目维护</td><td>条目增删、版本回退与日常巡查。</td></tr>'
 +'<tr><td>川流</td><td>技术维护</td><td>站点程序、搜索与账号系统。</td></tr>'
 +'<tr><td>青囊</td><td>内容编辑</td><td>魔法史与八大家条目编订。</td></tr>'
 +'<tr><td>雾丘</td><td>校对</td><td>经传文本校对与注释核查。</td></tr>'
 +'<tr><td>守夜人</td><td>社区</td><td>讨论区与读者来信处理。</td></tr></table>'
 +'<p>数据接口与批量导出事宜见分类索引与全部条目页。</p>'
 +'<p class="muted">本页面最后修订于2026年12月29日</p>';
setTimeout(function(){
 try{localStorage.setItem(KEY,'1')}catch(e){}
 main.classList.add('vigil-glitching');
 setTimeout(function(){main.classList.remove('vigil-glitching');maintenance()},700);
},2800);
})();

/* 主线（分支 script-v2 新剧本）：正常首页→协议划字→讨论排班痕迹→私信暗示档号→搜关键词+数字进内部版→名单→回首页新闻 */
(function(){
"use strict";
if(location.hash==='#vigil-reset'){try{localStorage.removeItem('vigil-kicked');localStorage.removeItem('vigil-leaked')}catch(e){}}
var BASE=(document.body&&document.body.dataset.base)||'';
/* 结局后：首页新闻动态首条 */
try{
 if(localStorage.getItem('vigil-leaked')&&!/\/wiki\/|\/en\/|\/archive/.test(location.pathname)){
  document.querySelectorAll('.home-grid .box,.box').forEach(function(box){
   var h=box.querySelector('h2');if(!h||h.textContent.indexOf('新闻')<0)return;
   if(box.querySelector('.leak-news'))return;
   var ul=box.querySelector('ul');if(!ul)return;
   var li=document.createElement('li');li.className='leak-news';
   li.textContent='圣殿内部档案疑似外泄，联合调查组介入，相关系统紧急维护。';
   ul.insertBefore(li,ul.firstChild);
  });
 }
}catch(e){}
/* 顶栏搜索：关键词+数字档号 → 内部版对应栏目（重复他的调阅） */
var MAP={98620:'zhou',37482:'shengdian',61789:'lin',6128:'chu',12460:'liulang',18270:'list'};
function tryArchive(raw){
 var v=String(raw||'').replace(/[\s+＋:：]/g,'');var n=0;
 for(var i=0;i<v.length;i++)n=(n*31+v.charCodeAt(i))%100000;
 var slug=MAP[n];if(!slug)return false;
 try{sessionStorage.setItem('vigil-archive-'+slug,'1')}catch(e){}
 location.href=BASE+'archive/'+slug+'/';return true;
}
document.querySelectorAll('input#q,input[name="q"],.search input').forEach(function(inp){
 inp.addEventListener('keydown',function(e){if(e.key==='Enter'&&tryArchive(inp.value)){e.preventDefault();e.stopPropagation();}},true);
 var btn=inp.parentElement&&inp.parentElement.querySelector('button');
 if(btn)btn.addEventListener('click',function(e){if(tryArchive(inp.value)){e.preventDefault();e.stopPropagation();}},true);
});
/* 协议页：划字恢复，不解释 */
var path='';try{path=decodeURIComponent(location.pathname)}catch(e){}
if(path.indexOf('魔法世界与普通世界互不干涉及信息保密协议')>-1){
 var main=document.querySelector('main');if(!main)return;
 var words=main.querySelectorAll('.glitch-word');
 function strike(){words.forEach(function(w,i){setTimeout(function(){w.style.textDecoration='line-through';w.style.color='#b03a2e'},i*350);
  setTimeout(function(){w.style.textDecoration='';w.style.color=''},i*350+1400);});}
 setTimeout(strike,900);
 var done=false;addEventListener('scroll',function(){if(!done&&scrollY>120){done=true;strike();}});
}
})();

/* 2027-01-02 新梳理：清心=教派包装/传讯密码本，周文梦破译一部分；
   公共留言区姐弟以清墟经为密码本；清心与清墟无关系，各自栏目不写关系。 */
(function(){
"use strict";
var BASE=(document.body&&document.body.dataset.base)||'';
var path='';try{path=decodeURIComponent(location.pathname)}catch(e){path=location.pathname}
var main=document.querySelector('main');
function stripRelation(other){
 if(!main)return;
 main.querySelectorAll('p,li').forEach(function(el){
  if(el.textContent.indexOf(other)>-1&&/关系|对应|互文|同源|姐妹篇/.test(el.textContent))el.remove();});
}
function appendSec(title,html){
 if(!main||main.querySelector('[data-vigil="'+title+'"]'))return;
 var s=document.createElement('section');s.dataset.vigil=title;
 s.innerHTML='<h2>'+title+'</h2>'+html;main.appendChild(s);
}
if(path.indexOf('/wiki/清心本经')>-1){
 stripRelation('清墟经');
 appendSec('近现代接受','<p>近现代民间团体中，有以古约异文为据者，如<a href="'+BASE+'wiki/清心读书会/">清心读书会</a>，自印经文册供成员共读，册中选段顺序与通行本不合。研究者指出，此类团体借经文华丽辞藻招徕成员，所供奉者并非经义本身；其册中异文亦被用作内部传讯的对照本。圣殿机构曾将相关活动列入观察，后以民俗纠纷归档。</p>');
}
if(path.indexOf('/wiki/清墟经')>-1){stripRelation('清心本经');}
if(path.indexOf('/wiki/魔法史')>-1){
 appendSec('雾衡','<p>地方灾变期间，仪式师<a href="'+BASE+'wiki/雾衡/">雾衡</a>主持禁忌仪式，事后下落不明，墓葬无确指。后世记载分歧极大：官修史书斥其为祸首，地方传说则称其以身封存灾变。此人是否实有其人，学界至今未定。</p>');
}
if(path.indexOf('/wiki/圣科院')>-1){
 appendSec('建筑与维修','<p>圣科院礼堂、钟楼、图书馆与宿舍区地下管线相通，历年维修工单分属不同部门。2026年12月，礼堂地下线路检修期间，附厅仍照常外借，活动登记与课程表时有对不上之处，校方称系排期调整。</p>');
}
/* 搜索直达新页 */
var DIRECT={'清心读书会':'wiki/清心读书会/','雾衡':'wiki/雾衡/','公共留言区':'board/','留言区':'board/','周文金':'user/zhouwenjin/'};
document.querySelectorAll('input#q,.search input').forEach(function(inp){
 inp.addEventListener('keydown',function(e){
  var v=inp.value.trim();
  if(e.key==='Enter'&&DIRECT[v]){e.preventDefault();e.stopPropagation();location.href=BASE+DIRECT[v];}
 },true);
});
/* 页脚加公共留言区入口 */
var foot=document.querySelector('footer .footlinks');
if(foot&&!foot.querySelector('[data-board]')){
 var a=document.createElement('a');a.href=BASE+'board/';a.textContent='公共留言区';a.dataset.board='1';
 foot.appendChild(document.createTextNode(' '));foot.appendChild(a);
}
})();
