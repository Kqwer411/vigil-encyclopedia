(function(){
"use strict";
var app=document.getElementById('app');
var DATA=null, seq=[], current=null, sidebarBook=null;
var prefs={fs:+(localStorage.getItem('bajia-fs')||19),
  night:localStorage.getItem('bajia-night')==='1'};

function applyPrefs(){
  document.body.classList.toggle('night',prefs.night);
  document.documentElement.style.setProperty('--fs',prefs.fs+'px');
  document.getElementById('nightBtn').textContent=prefs.night?'日间':'夜间';
  document.getElementById('tabNightLabel').textContent=prefs.night?'日间':'夜间';
}
function setNight(){prefs.night=!prefs.night;
  localStorage.setItem('bajia-night',prefs.night?'1':'0');applyPrefs();}
function setFs(d){prefs.fs=Math.min(26,Math.max(15,prefs.fs+d));
  localStorage.setItem('bajia-fs',prefs.fs);applyPrefs();}
document.getElementById('nightBtn').addEventListener('click',setNight);
document.getElementById('tabNight').addEventListener('click',setNight);
document.getElementById('fsDown').addEventListener('click',function(){setFs(-1);});
document.getElementById('fsUp').addEventListener('click',function(){setFs(1);});
document.getElementById('sideFsDown').addEventListener('click',function(){setFs(-1);});
document.getElementById('sideFsUp').addEventListener('click',function(){setFs(1);});

/* drawer (tablet + mobile) */
function openDrawer(){document.body.classList.add('drawer-open');}
function closeDrawer(){document.body.classList.remove('drawer-open');}
document.getElementById('drawerBtn').addEventListener('click',openDrawer);
document.getElementById('tabDir').addEventListener('click',openDrawer);
document.getElementById('drawerClose').addEventListener('click',closeDrawer);
document.getElementById('scrim').addEventListener('click',closeDrawer);

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function toast(msg){var t=document.getElementById('toast');t.textContent=msg;
  t.classList.add('show');setTimeout(function(){t.classList.remove('show');},1800);}
function bookById(id){return DATA.books.filter(function(b){return b.id===id;})[0];}
function famById(id){return DATA.families.filter(function(f){return f.id===id;})[0];}
function chapterOf(book,n){return book.chapters.filter(function(c){return c.n===n;})[0];}
function refZh(book,ch,v){return book.title+' '+ch+(v?':'+v:'');}
function readUrl(book,ch,verse){return '#/read/'+book.id+'/'+ch+(verse?'?verse='+verse:'');}
var CN='零一二三四五六七八九';
function cnNum(n){
  if(n<10)return CN[n];
  if(n<20)return '十'+(n%10?CN[n%10]:'');
  if(n<100)return CN[Math.floor(n/10)]+'十'+(n%10?CN[n%10]:'');
  return String(n);
}
function lastRead(){
  try{var s=JSON.parse(localStorage.getItem('bajia-last')||'null');if(!s)return null;
    var b=bookById(s.b),c=b&&chapterOf(b,s.c);return c?{book:b,ch:c}:null;}catch(e){return null;}
}

fetch('data.json').then(function(r){return r.json();}).then(function(d){
  DATA=d;
  DATA.families.forEach(function(f){
    f.books.forEach(function(id){var b=bookById(id);if(!b)return;
      b.chapters.forEach(function(c){seq.push({book:b,ch:c});});});
  });
  buildSidebar();applyPrefs();route();
}).catch(function(e){if(window.console)console.error(e);app.innerHTML='<p class="loading">加载失败，请刷新。</p>';});

function buildSidebar(){
  var html='';
  DATA.families.forEach(function(f){
    html+='<div class="side-fam">'+esc(f.name)+'</div>';
    f.books.forEach(function(id){
      var b=bookById(id);if(!b)return;
      html+='<div class="side-book" data-book="'+b.id+'">'+
        '<button type="button" class="side-book-btn" data-book="'+b.id+'">'+
        '<span>'+esc(b.title)+'</span><span class="chev">›</span></button>'+
        '<div class="side-chs">'+b.chapters.map(function(c){
          return '<a data-ch="'+b.id+'/'+c.n+'" href="'+readUrl(b,c.n)+'">'+
            '<span class="n">'+c.n+'</span><span>'+esc(c.title)+'</span></a>';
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
  document.querySelectorAll('.side-foot a').forEach(function(a){
    a.addEventListener('click',closeDrawer);});
  var sh=document.getElementById('sideHome');
  if(sh)sh.addEventListener('click',closeDrawer);
}
function syncSidebar(){
  var nav=document.getElementById('sideNav');if(!nav)return;
  var openId=current?current.book.id:sidebarBook;
  nav.querySelectorAll('.side-book').forEach(function(w){
    if(w.dataset.book!==openId)w.classList.remove('open');});
  nav.querySelectorAll('.side-chs a').forEach(function(a){
    var on=current&&a.dataset.ch===current.book.id+'/'+current.ch.n;
    a.classList.toggle('on',!!on);
    if(on){a.closest('.side-book').classList.add('open');
      a.scrollIntoView({block:'nearest'});}
  });
  if(openId&&!current){var w=nav.querySelector('.side-book[data-book="'+openId+'"]');
    if(w)w.classList.add('open');}
  nav.querySelectorAll('.side-book-btn').forEach(function(btn){
    btn.classList.toggle('on',btn.dataset.book===openId);});
}

window.addEventListener('hashchange',route);
function route(){
  if(!DATA)return;
  var h=location.hash.replace(/^#\/?/,'');
  var parts=h.split('?'), path=parts[0].split('/').filter(Boolean);
  var q={};(parts[1]||'').split('&').forEach(function(kv){
    var i=kv.indexOf('=');if(i>0)q[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1));});
  closeDrawer();window.scrollTo(0,0);
  if(!path.length)return home();
  if(path[0]==='book')return bookPage(path[1]);
  if(path[0]==='read')return readPage(path[1],+path[2],q);
  if(path[0]==='search')return searchPage(q.q||'');
  if(path[0]==='about')return aboutPage();
  home();
}
function setTitle(t){
  document.getElementById('mobileTitle').innerHTML=
    '<span class="seal seal-sm" aria-hidden="true">'+esc(DATA.meta.seal)+'</span>'+
    '<span class="mt-text">'+esc(t)+'</span>';
  document.title=t===DATA.meta.title?DATA.meta.title:t+' | '+DATA.meta.title;
}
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
    'placeholder="搜索原文，如 量气，或 衡气篇 1:3" value="'+esc(val||'')+'" aria-label="搜索原文">'+
    '<button type="submit">搜索</button></form>';
}
function goSearch(v){
  v=(v||'').trim();if(!v)return;
  var ref=parseRef(v);
  if(ref)location.hash=readUrl(ref.book,ref.ch,ref.verse).slice(1);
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
  s=s.trim().replace(/[《》]/g,'');
  var m=s.match(/^(.+?)\s*(\d+)\s*(?:[:：.]\s*(\d+))?$/);
  if(m){
    var book=DATA.books.filter(function(b){
      return b.title===m[1].trim()||b.id===m[1].trim().toLowerCase();})[0];
    if(book&&chapterOf(book,+m[2]))
      return {book:book,ch:+m[2],verse:m[3]?+m[3]:null};
    return null;
  }
  /* 书名 篇名，如「衡气篇 量气」 */
  var parts=s.split(/\s+/);
  if(parts.length===2){
    var b2=DATA.books.filter(function(b){return b.title===parts[0];})[0];
    if(b2){
      var c=b2.chapters.filter(function(c){return c.title===parts[1];})[0];
      if(c)return {book:b2,ch:c.n,verse:null};
    }
  }
  return null;
}

function home(){
  current=null;sidebarBook=null;setTitle(DATA.meta.title);setRoute('home');syncSidebar();
  var all=[];seq.forEach(function(s){s.ch.verses.forEach(function(v){
    all.push({book:s.book,ch:s.ch,v:v});});});
  var now=new Date(), day=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
  var pick=all[(now.getFullYear()*372+day)%all.length];
  var last=lastRead();
  var first=seq[0];
  var nCh=seq.length, nV=all.length;
  var html='<div class="page home-page"><div class="home-hero">'+
    '<h1 class="home-title">'+esc(DATA.meta.title)+
    '<span class="seal seal-lg" aria-hidden="true">'+esc(DATA.meta.seal)+'</span></h1>'+
    '<div class="home-intro">'+DATA.meta.intro.map(function(p){
      return '<p>'+esc(p)+'</p>';}).join('')+'</div>'+
    '<p class="home-stats">现收 '+DATA.families.length+' 家 '+DATA.books.length+
    ' 部 '+nCh+' 篇 '+nV+' 节</p>'+
    '<div class="home-actions">'+
    '<a class="start-btn" href="'+readUrl(first.book,first.ch.n)+'">开始阅读</a>'+
    (last?'<a class="continue-btn" href="'+readUrl(last.book,last.ch.n)+'">'+
      '继续阅读 '+esc(last.book.title)+' 第'+cnNum(last.ch.n)+'篇 '+esc(last.ch.title)+'</a>':'')+
    '</div></div>'+
    '<hr class="ink-rule">'+
    '<div class="today"><div class="t-label">今日一节</div>'+
    '<div class="t-text">'+esc(pick.v.text)+'</div>'+
    '<div class="t-ref"><a href="'+readUrl(pick.book,pick.ch.n,pick.v.n)+'">'+
    esc(refZh(pick.book,pick.ch.n,pick.v.n))+' '+esc(pick.ch.title)+'</a></div></div>'+
    '<hr class="ink-rule"><div class="home-books">';
  DATA.families.forEach(function(f){
    html+='<section class="home-fam"><h2>'+esc(f.name)+'</h2><div class="book-list">';
    f.books.forEach(function(id){
      var b=bookById(id);if(!b)return;
      html+='<a href="#/book/'+b.id+'"><span class="bt">'+esc(b.title)+'</span>'+
        '<span class="bm">'+esc(b.author)+' '+esc(b.role)+'</span>'+
        '<span class="chev">›</span></a>';
    });
    html+='</div></section>';
  });
  html+='</div><p class="foot-note"><a href="../wiki/八大家/">守灵夜百科 八大家条目</a></p></div>';
  app.innerHTML=html;
}

function bookPage(id){
  var b=bookById(id);if(!b)return home();
  current=null;sidebarBook=b.id;setTitle(b.title);setRoute('book');syncSidebar();
  var fam=famById(b.family);
  var rows=[['作者',b.author],['年代',b.era],['卷数',b.volumes],['存佚',b.survival],
    ['所属',fam?fam.name:''],['文体',b.genre]]
    .filter(function(r){return r[1];});
  var html='<div class="page">'+
    '<nav class="crumb"><a href="#/">首页</a> / '+esc(fam?fam.name:'')+' / '+esc(b.title)+'</nav>'+
    '<div class="book-head"><h1>'+esc(b.title)+'</h1>'+
    '<span class="seal seal-lg" aria-hidden="true">'+esc((fam?fam.name:'').slice(0,2))+'</span></div>'+
    '<div class="book-sub">'+esc(b.role)+'</div>'+
    (b.intro?'<p class="book-intro">'+esc(b.intro)+'</p>':'')+
    '<dl class="meta-table">'+rows.map(function(r){
      return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>';}).join('')+'</dl>'+
    (b.excerptNote?'<p class="excerpt-note">'+esc(b.excerptNote)+'</p>':'')+
    '<h2>篇目</h2><div class="ch-list">'+b.chapters.map(function(c){
      return '<a href="'+readUrl(b,c.n)+'"><span class="n">第'+cnNum(c.n)+'篇</span>'+
        '<span class="t">'+esc(c.title)+'</span>'+
        '<span class="c">'+c.verses.length+' 节</span></a>';
    }).join('')+'</div>'+
    (b.notes&&b.notes.length?b.notes.map(function(n){
      return '<p class="excerpt-note">'+esc(n)+'</p>';}).join(''):'')+
    '<a class="back-home" href="#/">回首页</a></div>';
  app.innerHTML=html;
}

function readPage(id,chNum,q){
  var b=bookById(id);if(!b)return home();
  var ch=chapterOf(b,chNum);if(!ch)return bookPage(id);
  current={book:b,ch:ch};
  localStorage.setItem('bajia-last',JSON.stringify({b:b.id,c:ch.n}));
  setTitle(b.title+' 第'+cnNum(ch.n)+'篇');setRoute('read');syncSidebar();
  var fam=famById(b.family);
  var idx=seq.findIndex(function(s){return s.book===b&&s.ch===ch;});
  var prev=seq[idx-1],next=seq[idx+1];
  var html='<div class="page read-page">'+
    '<nav class="crumb"><a href="#/">首页</a> / '+esc(fam?fam.name:'')+
    ' / <a href="#/book/'+b.id+'">'+esc(b.title)+'</a></nav>'+
    '<div class="read-kicker">'+esc(b.title)+' 第'+cnNum(ch.n)+'篇</div>'+
    '<h1 class="read-title">'+esc(ch.title)+'</h1>'+
    (ch.note?'<div class="read-sub">'+esc(ch.note)+'</div>':'')+
    '<hr class="ink-rule">'+
    '<div class="verses">'+ch.verses.map(function(vr){
      return '<p class="verse" id="v'+vr.n+'"><span class="vnum" title="复制引用" data-ref="'+
        esc(refZh(b,ch.n,vr.n))+'">'+vr.n+'</span>'+esc(vr.text)+'</p>';
    }).join('')+'</div>'+
    '<nav class="chapter-nav">'+
    (prev?'<a href="'+readUrl(prev.book,prev.ch.n)+'"><span class="dir">上一篇</span>'+
      '<span class="t">'+esc(prev.book.title)+' '+esc(prev.ch.title)+'</span></a>':'<span></span>')+
    (next?'<a class="next" href="'+readUrl(next.book,next.ch.n)+'"><span class="dir">下一篇</span>'+
      '<span class="t">'+esc(next.book.title)+' '+esc(next.ch.title)+'</span></a>':'<span></span>')+
    '</nav><a class="back-home" href="#/">回首页</a></div>';
  app.innerHTML=html;
  app.querySelectorAll('.vnum').forEach(function(el){
    el.addEventListener('click',function(){
      var ref=el.dataset.ref;
      if(navigator.clipboard)navigator.clipboard.writeText('《'+ref.replace(' ','》'));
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
  current=null;sidebarBook=null;setTitle('搜索');setRoute('search');syncSidebar();
  var html='<div class="page"><h1>搜索</h1>'+searchForm(q);
  if(q){
    var bookHits=[],chHits=[],verseHits=[];
    DATA.books.forEach(function(b){
      if(b.title.indexOf(q)>=0||(b.author&&b.author.indexOf(q)>=0))
        bookHits.push(b);
      b.chapters.forEach(function(c){
        if(c.title.indexOf(q)>=0)chHits.push({book:b,ch:c});
        c.verses.forEach(function(vr){
          if(vr.text.indexOf(q)>=0)verseHits.push({book:b,ch:c,vr:vr});
        });
      });
    });
    var total=bookHits.length+chHits.length+verseHits.length;
    html+='<p class="result-count">共 '+total+' 处</p>';
    html+=bookHits.map(function(b){
      var fam=famById(b.family);
      return '<div class="hit"><span class="kind">书名</span>'+
        '<a class="ref" href="#/book/'+b.id+'">'+esc(b.title)+'</a>'+
        '<div class="hit-text">'+highlight(b.title,q)+' '+esc(b.author)+
        ' '+esc(fam?fam.name:'')+' '+esc(b.role)+'</div></div>';
    }).join('');
    html+=chHits.map(function(h){
      return '<div class="hit"><span class="kind">篇名</span>'+
        '<a class="ref" href="'+readUrl(h.book,h.ch.n)+'">'+
        esc(refZh(h.book,h.ch.n))+'</a>'+
        '<div class="hit-text">'+highlight(h.ch.title,q)+'</div></div>';
    }).join('');
    html+=verseHits.slice(0,200).map(function(h){
      return '<div class="hit"><span class="kind">正文</span>'+
        '<a class="ref" href="'+readUrl(h.book,h.ch.n,h.vr.n)+'">'+
        esc(refZh(h.book,h.ch.n,h.vr.n))+' '+esc(h.ch.title)+'</a>'+
        '<div class="hit-text">'+highlight(h.vr.text,q)+'</div></div>';
    }).join('');
    if(verseHits.length>200)
      html+='<p class="result-count">正文只显示前 200 处，请缩小关键词。</p>';
    if(!total)html+='<p class="result-count">没有找到。换一个词试试。</p>';
  }
  app.innerHTML=html+'</div>';bindSearch();
  var inp=document.getElementById('searchInput');if(inp&&!q)inp.focus();
}

function aboutPage(){
  current=null;sidebarBook=null;setTitle('关于');setRoute('about');syncSidebar();
  app.innerHTML='<div class="page"><h1>关于</h1><div class="plain">'+
  DATA.meta.about.map(function(p){return '<p>'+esc(p)+'</p>';}).join('')+
  '<p>条目介绍见<a href="../wiki/八大家/">守灵夜百科</a>。</p></div>'+
  '<a class="back-home" href="#/">回首页</a></div>';
}
applyPrefs();
})();
