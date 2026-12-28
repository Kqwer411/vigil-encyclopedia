(function(){
"use strict";
var app=document.getElementById('app');
var DATA=null, seq=[], current=null;
var prefs={v:localStorage.getItem('canon-v')||'zh', fs:+(localStorage.getItem('canon-fs')||19),
  night:localStorage.getItem('canon-night')==='1'};
var LANGS=[['zh','中文'],['en','English'],['anc','斋语'],['par','对照'],['note','评注']];

function applyPrefs(){
  document.body.classList.toggle('night',prefs.night);
  document.documentElement.style.setProperty('--fs',prefs.fs+'px');
  document.getElementById('nightBtn').textContent=prefs.night?'日间':'夜间';
  document.getElementById('tabNightLabel').textContent=prefs.night?'日间':'夜间';
  document.querySelectorAll('#versionSeg button').forEach(function(b){
    b.classList.toggle('on',b.dataset.v===prefs.v);});
}
function setNight(){prefs.night=!prefs.night;
  localStorage.setItem('canon-night',prefs.night?'1':'0');applyPrefs();}
function setFs(d){prefs.fs=Math.min(26,Math.max(15,prefs.fs+d));
  localStorage.setItem('canon-fs',prefs.fs);applyPrefs();}
document.getElementById('nightBtn').addEventListener('click',setNight);
document.getElementById('tabNight').addEventListener('click',setNight);
document.getElementById('fsDown').addEventListener('click',function(){setFs(-1);});
document.getElementById('fsUp').addEventListener('click',function(){setFs(1);});
document.getElementById('sideFsDown').addEventListener('click',function(){setFs(-1);});
document.getElementById('sideFsUp').addEventListener('click',function(){setFs(1);});
document.querySelectorAll('#versionSeg button').forEach(function(b){
  b.addEventListener('click',function(){setVersion(b.dataset.v);});});
function setVersion(v){
  prefs.v=v;localStorage.setItem('canon-v',v);applyPrefs();
  if(current)location.hash=readUrl(current.book,current.ch.n,v).slice(1);
}
document.getElementById('tabPar').addEventListener('click',function(){
  var t=current||lastRead()||{book:DATA.books[0],ch:DATA.books[0].chapters[0]};
  prefs.v='par';localStorage.setItem('canon-v','par');applyPrefs();
  location.hash=readUrl(t.book,t.ch.n,'par').slice(1);
});

/* drawer (tablet + mobile) */
function openDrawer(){document.body.classList.add('drawer-open');}
function closeDrawer(){document.body.classList.remove('drawer-open');}
document.getElementById('drawerBtn').addEventListener('click',openDrawer);
document.getElementById('tabDir').addEventListener('click',openDrawer);
document.getElementById('drawerClose').addEventListener('click',closeDrawer);
document.getElementById('scrim').addEventListener('click',closeDrawer);

function esc(s){return String(s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function toast(msg){var t=document.getElementById('toast');t.textContent=msg;
  t.classList.add('show');setTimeout(function(){t.classList.remove('show');},1800);}
function bookById(id){return DATA.books.filter(function(b){return b.id===id;})[0];}
function chapterOf(book,n){return book.chapters.filter(function(c){return c.n===n;})[0];}
function refZh(book,ch,v){return book.zh+' '+ch+(v?':'+v:'');}
function readUrl(book,ch,v,verse){return '#/read/'+book.id+'/'+ch+(v?'?v='+v:'')+(verse?'&verse='+verse:'');}
function lastRead(){
  try{var s=JSON.parse(localStorage.getItem('canon-last')||'null');if(!s)return null;
    var b=bookById(s.b),c=b&&chapterOf(b,s.c);return c?{book:b,ch:c}:null;}catch(e){return null;}
}

fetch('data.json?v=20261228qx').then(function(r){return r.json();}).then(function(d){
  DATA=d;
  DATA.books.forEach(function(b){b.chapters.forEach(function(c){seq.push({book:b,ch:c});});});
  buildSidebar();applyPrefs();route();
}).catch(function(){app.innerHTML='<p class="loading">加载失败，请刷新。</p>';});

function buildSidebar(){
  var html='';
  DATA.divisions.forEach(function(div){
    html+='<div class="side-div">'+esc(div.zh)+'</div>';
    DATA.books.filter(function(b){return b.division===div.id;}).forEach(function(b){
      if(!b.chapters.length){
        html+='<div class="side-book empty"><span>'+esc(b.zh)+'</span></div>';return;
      }
      html+='<div class="side-book" data-book="'+b.id+'">'+
        '<button type="button" class="side-book-btn" data-book="'+b.id+'">'+
        '<span>'+esc(b.zh)+'</span><span class="chev">›</span></button>'+
        '<div class="side-chs">'+b.chapters.map(function(c){
          return '<a data-ch="'+b.id+'/'+c.n+'" href="'+readUrl(b,c.n,prefs.v)+'">'+c.n+'</a>';
        }).join('')+'</div></div>';
    });
  });
  var nav=document.getElementById('sideNav');nav.innerHTML=html;
  nav.querySelectorAll('.side-book-btn').forEach(function(btn){
    btn.addEventListener('click',function(){
      var wrap=btn.parentElement, was=wrap.classList.contains('open');
      nav.querySelectorAll('.side-book.open').forEach(function(w){w.classList.remove('open');});
      if(!was)wrap.classList.add('open');
    });});
  nav.querySelectorAll('.side-chs a').forEach(function(a){
    a.addEventListener('click',closeDrawer);});
  nav.querySelectorAll('.side-foot a, .side-foot button').forEach(function(){});
  document.querySelectorAll('.side-foot a').forEach(function(a){
    a.addEventListener('click',closeDrawer);});
  var sh=document.getElementById('sideHome');
  if(sh)sh.addEventListener('click',closeDrawer);
}
function syncSidebar(){
  var nav=document.getElementById('sideNav');if(!nav)return;
  nav.querySelectorAll('.side-chs a').forEach(function(a){
    var on=current&&a.dataset.ch===current.book.id+'/'+current.ch.n;
    a.classList.toggle('on',!!on);
    if(on){a.closest('.side-book').classList.add('open');
      a.scrollIntoView({block:'nearest'});}
  });
  nav.querySelectorAll('.side-book-btn').forEach(function(btn){
    btn.classList.toggle('on',!!current&&btn.dataset.book===current.book.id);});
}

window.addEventListener('hashchange',route);
function route(){
  if(!DATA)return;
  var h=location.hash.replace(/^#\/?/,'');
  var parts=h.split('?'), path=parts[0].split('/').filter(Boolean);
  var q={};(parts[1]||'').split('&').forEach(function(kv){
    var i=kv.indexOf('=');if(i>0)q[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1));});
  closeDrawer();window.scrollTo(0,0);
  document.body.classList.remove('par-mode');
  if(!path.length)return home();
  if(path[0]==='book')return bookPage(path[1]);
  if(path[0]==='read')return readPage(path[1],+path[2],q);
  if(path[0]==='search')return searchPage(q.q||'');
  if(path[0]==='about')return aboutPage();
  if(path[0]==='lexicon')return lexiconPage();
  home();
}
function setTitle(t){document.getElementById('mobileTitle').textContent=t;
  document.title=t==='清心本经'?'清心本经':t+' | 清心本经';}
function setRoute(name){
  document.body.dataset.route=name;
  [['topHome','home'],['sideHome','home'],['tabHome','home'],['tabSearch','search']]
  .forEach(function(pair){
    var el=document.getElementById(pair[0]);if(!el)return;
    var on=name===pair[1];
    el.classList.toggle('on',on);
    if(on)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
}

function searchForm(val){
  return '<form class="searchbox" id="searchForm"><input id="searchInput" type="search" '+
    'placeholder="搜索经文，如 雾，或 雾卷 1:3" value="'+esc(val||'')+'" aria-label="搜索经文">'+
    '<button type="submit">搜索</button></form>';
}
function goSearch(v){
  v=(v||'').trim();if(!v)return;
  var ref=parseRef(v);
  if(ref)location.hash=readUrl(ref.book,ref.ch,prefs.v,ref.verse).slice(1);
  else location.hash='/search?q='+encodeURIComponent(v);
}
function bindSearch(){
  var f=document.getElementById('searchForm');if(!f)return;
  f.addEventListener('submit',function(e){e.preventDefault();
    goSearch(document.getElementById('searchInput').value);});
}
document.getElementById('topSearchForm').addEventListener('submit',function(e){
  e.preventDefault();goSearch(document.getElementById('topSearchInput').value);});
function parseRef(s){
  var m=s.trim().match(/^(.+?)\s*(\d+)\s*(?:[:：.]\s*(\d+))?$/);if(!m)return null;
  var name=m[1].trim().toLowerCase().replace(/卷$/,'');
  var aliases={};
  DATA.books.forEach(function(b){
    aliases[b.zh.replace(/卷$/,'')]=b;aliases[b.zh]=b;
    aliases[b.en.toLowerCase()]=b;aliases[b.id]=b;
    (b.alias||[]).forEach(function(a){aliases[a.toLowerCase()]=b;});
  });
  var book=aliases[name]||aliases[m[1].trim()];
  if(!book)return null;
  var ch=+m[2];
  if(!chapterOf(book,ch))return null;
  return {book:book,ch:ch,verse:m[3]?+m[3]:null};
}

function home(){
  current=null;setTitle('清心本经');setRoute('home');syncSidebar();
  var all=[];seq.forEach(function(s){s.ch.verses.forEach(function(v){
    all.push({book:s.book,ch:s.ch,v:v});});});
  var now=new Date(), day=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
  var pick=all[(now.getFullYear()*372+day)%all.length];
  var last=lastRead();
  var first={book:DATA.books[0],ch:DATA.books[0].chapters[0]};
  var html='<div class="page home-page">'+
    '<h1 class="home-title">清心本经</h1>'+
    '<div class="home-intro">'+
    '<p>《清心本经》是听者会传下来的经典，分古约、新编两大部，共二十四卷。</p>'+
    '<p>古约从雾与花写起，写第一听者、空心者闻息、神迹与斋戒。新编写门徒、书信、先知与末卷。守仓迁藏一类记事收在别卷。</p>'+
    '<p>本站收中文、英文、斋语三版经文，可以切换，也可以三版对照读。搜索框里输入关键词，或者输入「雾卷 1:3」这样的引用，都能直接找到。</p>'+
    '</div>'+
    '<div class="home-actions">'+
    '<a class="start-btn" href="'+readUrl(first.book,first.ch.n,prefs.v)+'">开始阅读</a>'+
    (last?'<a class="continue-btn" href="'+readUrl(last.book,last.ch.n,prefs.v)+'">'+
      '继续阅读 '+esc(last.book.zh)+' 第'+last.ch.n+'章</a>':'')+
    '</div>'+
    '<div class="today"><div class="t-label">今日一节</div>'+
    '<div class="t-text">'+esc(pick.v.zh)+'</div>'+
    '<div class="t-ref"><a href="'+readUrl(pick.book,pick.ch.n,'zh',pick.v.n)+'">'+
    esc(refZh(pick.book,pick.ch.n,pick.v.n))+'</a></div></div>'+
    '<div class="home-books">';
  DATA.divisions.forEach(function(div){
    html+='<h2>'+esc(div.zh)+'</h2><div class="book-list">';
    DATA.books.filter(function(b){return b.division===div.id;}).forEach(function(b){
      if(b.chapters.length)
        html+='<a href="#/book/'+b.id+'"><span>'+esc(b.zh)+'</span><span class="chev">›</span></a>';
      else
        html+='<span class="empty"><span>'+esc(b.zh)+'</span></span>';
    });
    html+='</div>';
  });
  html+='</div><p class="foot-note">清心本经译经会 <a href="../wiki/清心本经/">守灵夜百科条目</a></p></div>';
  app.innerHTML=html;
}

function bookPage(id){
  var b=bookById(id);if(!b)return home();
  current=null;setTitle(b.zh);setRoute('book');syncSidebar();
  var html='<div class="page"><h1>'+esc(b.zh)+'</h1>';
  if(b.chapters.length){
    html+='<div class="ch-grid">'+b.chapters.map(function(c){
      return '<a href="'+readUrl(b,c.n,prefs.v)+'">'+c.n+'</a>';
    }).join('')+'</div>';
  }else html+='<p class="empty-note">暂无经文。</p>';
  app.innerHTML=html+'</div>';
}

function readPage(id,chNum,q){
  var b=bookById(id);if(!b)return home();
  var ch=chapterOf(b,chNum);if(!ch)return bookPage(id);
  var v=q.v||prefs.v;if(!LANGS.some(function(l){return l[0]===v;}))v='zh';
  if(v==='note'&&!ch.commentary)v='zh';
  var noteBtn=document.querySelector('#versionSeg button[data-v="note"]');
  if(noteBtn)noteBtn.style.display=ch.commentary?'':'none';
  prefs.v=v;localStorage.setItem('canon-v',v);applyPrefs();
  current={book:b,ch:ch};
  localStorage.setItem('canon-last',JSON.stringify({b:b.id,c:ch.n}));
  setTitle(b.zh+' 第'+ch.n+'章');setRoute('read');syncSidebar();
  document.body.classList.toggle('par-mode',v==='par');
  var idx=seq.findIndex(function(s){return s.book===b&&s.ch===ch;});
  var prev=seq[idx-1],next=seq[idx+1];
  var html='<div class="page read-page">'+
    '<h1 class="read-title">'+esc(b.zh)+' 第'+ch.n+'章</h1>'+
    (ch.title?'<div class="read-sub">'+esc(ch.title)+'</div>':'');
  if(v==='note'){
    html+='<div class="commentary"><div class="c-label">后人评注</div>'+
      '<p>'+esc(ch.commentary.zh)+'</p>'+
      '<p class="c-en">'+esc(ch.commentary.en)+'</p>'+
      '<p class="c-anc">'+esc(ch.commentary.anc)+'</p></div>';
  }else if(v==='par'){
    html+='<div class="parallel"><div class="p-row p-head"><div class="cell">中文</div>'+
      '<div class="cell">English</div><div class="cell">斋语</div></div>'+
      ch.verses.map(function(vr){
        return '<div class="p-row" id="v'+vr.n+'">'+
          '<div class="cell cell-zh"><span class="lang">中文</span><span class="vnum" data-ref="'+
            esc(refZh(b,ch.n,vr.n))+'">'+vr.n+'</span>'+esc(vr.zh)+'</div>'+
          '<div class="cell cell-en"><span class="lang">English</span>'+esc(vr.en)+'</div>'+
          '<div class="cell cell-anc"><span class="lang">斋语</span>'+esc(vr.anc)+'</div></div>';
      }).join('')+'</div>';
  }else{
    html+='<div class="verses lang-'+v+'">'+ch.verses.map(function(vr){
      return '<p class="verse" id="v'+vr.n+'"><span class="vnum" data-ref="'+
        esc(refZh(b,ch.n,vr.n))+'">'+vr.n+'</span>'+esc(vr[v])+'</p>';
    }).join('')+'</div>';
  }
  html+='<nav class="chapter-nav">'+
    (prev?'<a href="'+readUrl(prev.book,prev.ch.n,v)+'">上一章</a>':'<span></span>')+
    (next?'<a href="'+readUrl(next.book,next.ch.n,v)+'">下一章</a>':'<span></span>')+
    '</nav></div>';
  app.innerHTML=html;
  app.querySelectorAll('.vnum').forEach(function(el){
    el.addEventListener('click',function(){
      var ref=el.dataset.ref;
      if(navigator.clipboard)navigator.clipboard.writeText('《清心本经》'+ref);
      toast('已复制 '+ref);});});
  if(q.verse){
    var target=document.getElementById('v'+q.verse);
    if(target){target.scrollIntoView({block:'center'});target.classList.add('flash');}
  }
}

function highlight(text,q){
  var i=text.toLowerCase().indexOf(q.toLowerCase());if(i<0)return esc(text);
  return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>'+esc(text.slice(i+q.length));
}
function searchPage(q){
  current=null;setTitle('搜索');setRoute('search');syncSidebar();
  var html='<div class="page"><h1>搜索</h1>'+searchForm(q);
  if(q){
    var hits=[];
    seq.forEach(function(s){s.ch.verses.forEach(function(vr){
      ['zh','en','anc'].forEach(function(lang){
        if(vr[lang].toLowerCase().indexOf(q.toLowerCase())>=0)
          hits.push({book:s.book,ch:s.ch,vr:vr,lang:lang});
      });});
      if(s.ch.commentary&&s.ch.commentary.zh.toLowerCase().indexOf(q.toLowerCase())>=0)
        hits.push({book:s.book,ch:s.ch,vr:{n:0,zh:s.ch.commentary.zh},lang:'note'});
    });
    var langName={zh:'中文',en:'English',anc:'斋语',note:'评注'};
    html+='<p class="result-count">共 '+hits.length+' 处</p>'+
      hits.map(function(h){
        return '<div class="hit lang-'+h.lang+'"><a class="ref" href="'+readUrl(h.book,h.ch.n,h.lang,h.vr.n)+'">'+
          esc(refZh(h.book,h.ch.n,h.vr.n))+'（'+langName[h.lang]+'）</a>'+
          '<div class="hit-text">'+highlight(h.vr[h.lang],q)+'</div></div>';
      }).join('');
  }
  app.innerHTML=html+'</div>';bindSearch();
  var inp=document.getElementById('searchInput');if(inp&&!q)inp.focus();
}

function aboutPage(){
  current=null;setTitle('关于');setRoute('about');syncSidebar();
  app.innerHTML='<div class="page"><h1>关于</h1><div class="plain">'+
  '<p>《清心本经》分古约、新编两大部，共二十四卷六十三章。本站收录中文、英文、斋语三版经文。</p>'+
  '<p>中文版据英译本直译，保留转译的痕迹。英文版为 The Pureheart Canon。斋语版为原文转写，词义见<a href="#/lexicon">词表</a>。</p>'+
  '<p>引用格式：雾卷 1:3。搜索框里输入引用可以直接跳转，卷名中英文都可以。</p>'+
  '<p>条目介绍见<a href="../wiki/清心本经/">守灵夜百科</a>。</p></div></div>';
}
function lexiconPage(){
  current=null;setTitle('斋语词表');setRoute('lexicon');syncSidebar();
  var items=Object.keys(DATA.lexicon).sort().map(function(k){
    return '<div><b>'+esc(k)+'</b>　'+esc(DATA.lexicon[k])+'</div>';}).join('');
  app.innerHTML='<div class="page"><h1>斋语词表</h1><div class="lex-grid">'+items+'</div></div>';
}
applyPrefs();
})();
