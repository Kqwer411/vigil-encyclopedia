(function(){
"use strict";
var app=document.getElementById('app');
var DATA=null, seq=[], current=null, sidebarBook=null;
var prefs={fs:+(localStorage.getItem('bajia-fs')||19),
  night:localStorage.getItem('bajia-night')==='1',
  lang:localStorage.getItem('bajia-lang')==='s'?'s':'t'};
var L={
 t:{night:'夜間',day:'日間',search:'搜尋',searchOrig:'搜尋原文',cont:'繼續閱讀',
    wiki:'守靈夜百科',orig:'原文',trans:'譯文',both:'對照',notes:'註釋',
    prev:'上一篇',next:'下一篇',copyRef:'複製引用',copied:'已複製',
    notFound:'沒有找到。',about:'關於',loadFail:'載入失敗，請刷新。',
    only200:'正文只顯示前 200 處，請縮小關鍵詞。',langBtn:'簡體',
    chrome:{'玄典電子化計劃':'玄典電子化計劃','玄典电子化计划':'玄典電子化計劃',
      '首頁':'首頁','首页':'首頁','搜尋':'搜尋','搜索':'搜尋','關於':'關於','关于':'關於',
      '目錄':'目錄','目录':'目錄','載入中…':'載入中…','加载中…':'載入中…'}},
 s:{night:'夜间',day:'日间',search:'搜索',searchOrig:'搜索原文',cont:'继续阅读',
    wiki:'守灵夜百科',orig:'原文',trans:'译文',both:'对照',notes:'注释',
    prev:'上一篇',next:'下一篇',copyRef:'复制引用',copied:'已复制',
    notFound:'没有找到。',about:'关于',loadFail:'加载失败，请刷新。',
    only200:'正文只显示前 200 处，请缩小关键词。',langBtn:'繁體',
    chrome:{'玄典電子化計劃':'玄典电子化计划','玄典电子化计划':'玄典电子化计划',
      '首頁':'首页','首页':'首页','搜尋':'搜索','搜索':'搜索','關於':'关于','关于':'关于',
      '目錄':'目录','目录':'目录','載入中…':'加载中…','加载中…':'加载中…'}}
};
function t(){return L[prefs.lang];}
function applyChrome(){
  document.documentElement.lang=prefs.lang==='t'?'zh-Hant':'zh-Hans';
  var map=t().chrome;
  document.querySelectorAll('header,aside,nav.tabbar').forEach(function(root){
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(function(n){
      var v=n.nodeValue.trim();
      if(map[v])n.nodeValue=n.nodeValue.replace(v,map[v]);
    });
  });
  ['langBtn','sideLangBtn'].forEach(function(id){
    var el=document.getElementById(id);if(el)el.textContent=t().langBtn;});
}

function applyPrefs(){
  document.body.classList.toggle('night',prefs.night);
  document.documentElement.style.setProperty('--fs',prefs.fs+'px');
  document.getElementById('nightBtn').textContent=prefs.night?t().day:t().night;
  document.getElementById('tabNightLabel').textContent=prefs.night?t().day:t().night;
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
/* desktop sidebar collapse, remembered */
if(localStorage.getItem('bajia-side')==='0')document.body.classList.add('side-collapsed');
var sideToggle=document.getElementById('sideToggle');
if(sideToggle)sideToggle.addEventListener('click',function(){
  var c=document.body.classList.toggle('side-collapsed');
  try{localStorage.setItem('bajia-side',c?'0':'1');}catch(e){}
});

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

var CACHE={}, loadSeq=0;
function fetchLang(lang){
  if(CACHE[lang])return Promise.resolve(CACHE[lang]);
  var v='?v=20261228l',lg='.'+lang+'.json'+v;
  return Promise.all([
    fetch('data'+lg).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}),
    fetch('classics'+lg).then(function(r){return r.json();}).catch(function(){return{books:[]};}),
    fetch('data2'+lg).then(function(r){return r.json();}).catch(function(){return{books:[]};})
  ]).then(function(ds){
    var d=ds[0];d.books=d.books.concat(ds[1].books||[],ds[2].books||[]);
    CACHE[lang]=d;return d;
  });
}
function loadData(){
  var my=++loadSeq, lang=prefs.lang;
  if(!CACHE[lang])app.innerHTML='<p class="loading">'+t().chrome['載入中…']+'</p>';
  return fetchLang(lang).then(function(d){
    if(my!==loadSeq)return;
    DATA=d;seq=[];
    DATA.families.forEach(function(f){
      f.books.forEach(function(id){var b=bookById(id);if(!b)return;
        b.chapters.forEach(function(c){seq.push({book:b,ch:c});});});
    });
    buildSidebar();applyChrome();applyPrefs();route();
    var other=lang==='t'?'s':'t';
    if(!CACHE[other])setTimeout(function(){fetchLang(other).catch(function(){});},600);
  }).catch(function(e){if(window.console)console.error(e);
    if(my!==loadSeq)return;
    app.innerHTML='<p class="loading">'+t().loadFail+'</p>';});
}
function setLang(){
  prefs.lang=prefs.lang==='t'?'s':'t';
  try{localStorage.setItem('bajia-lang',prefs.lang);}catch(e){}
  applyChrome();applyPrefs();
  toast(prefs.lang==='t'?'繁體':'简体');
  loadData();
}
document.getElementById('langBtn').addEventListener('click',setLang);
document.getElementById('sideLangBtn').addEventListener('click',function(){closeDrawer();setLang();});
loadData();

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
    'placeholder="'+t().searchOrig+'" value="'+esc(val||'')+'" aria-label="'+t().searchOrig+'">'+
    '<button type="submit">'+t().search+'</button></form>';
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
  var last=lastRead();
  var html='<div class="page home-page"><div class="home-hero">'+
    '<h1 class="home-title">'+esc(DATA.meta.title)+
    '<span class="seal seal-lg" aria-hidden="true">'+esc(DATA.meta.seal)+'</span></h1>'+
    (last?'<div class="home-actions"><a class="continue-btn" href="'+readUrl(last.book,last.ch.n)+'">'+
      t().cont+' 《'+esc(last.book.title)+'》'+esc(last.ch.title)+'</a></div>':'')+
    '</div><div class="home-books">';
  DATA.families.forEach(function(f){
    html+='<section class="home-fam"><h2>'+esc(f.name)+'</h2><div class="book-list">';
    f.books.forEach(function(id){
      var b=bookById(id);if(!b)return;
      html+='<a href="#/book/'+b.id+'"><span class="bt">'+esc(b.title)+'</span>'+
        '<span class="chev">›</span></a>';
    });
    html+='</div></section>';
  });
  html+='</div><p class="foot-note"><a href="../wiki/八大家/">'+t().wiki+'</a></p></div>';
  app.innerHTML=html;
}

function bookPage(id){
  var b=bookById(id);if(!b)return home();
  current=null;sidebarBook=b.id;setTitle(b.title);setRoute('book');syncSidebar();
  var html='<div class="page">'+
    '<h1>'+esc(b.title)+'</h1>'+
    '<div class="ch-list">'+b.chapters.map(function(c){
      return '<a href="'+readUrl(b,c.n)+'"><span class="n">'+c.n+'</span>'+
        '<span class="t">'+esc(c.title)+'</span></a>';
    }).join('')+'</div></div>';
  app.innerHTML=html;
}

function readPage(id,chNum,q){
  var b=bookById(id);if(!b)return home();
  var ch=chapterOf(b,chNum);if(!ch)return bookPage(id);
  current={book:b,ch:ch};
  localStorage.setItem('bajia-last',JSON.stringify({b:b.id,c:ch.n}));
  setTitle(b.title+' '+ch.title);setRoute('read');syncSidebar();
  var idx=seq.findIndex(function(s){return s.book===b&&s.ch===ch;});
  var prev=seq[idx-1],next=seq[idx+1];
  var mode=localStorage.getItem('bajia-mode')||'orig';
  var showNotes=localStorage.getItem('bajia-notes')!=='0';
  var html='<div class="page read-page">'+
    '<div class="read-kicker"><a href="#/book/'+b.id+'">\u300a'+esc(b.title)+'\u300b</a></div>'+
    '<h1 class="read-title">'+esc(ch.title)+'</h1>'+
    '<div class="mode-bar" role="tablist">'+
    [['orig',t().orig],['trans',t().trans],['both',t().both]].map(function(m){
      return '<button type="button" class="mode-btn'+(mode===m[0]?' on':'')+'" data-mode="'+m[0]+'">'+m[1]+'</button>';
    }).join('')+
    '<button type="button" class="mode-btn notes-btn'+(showNotes?' on':'')+'" id="notesBtn">'+t().notes+'</button></div>'+
    '<hr class="ink-rule">'+
    '<div class="verses mode-'+mode+'">'+ch.verses.map(function(vr){
      var vh=vr.img?'<p class="verse orig"><img class="plate" src="'+esc(vr.img)+'" alt="" loading="lazy"></p>':'<p class="verse orig" id="v'+vr.n+'"><span class="vnum" title="'+t().copyRef+'" data-ref="'+
        esc(refZh(b,ch.n,vr.n))+'">'+vr.n+'</span>'+esc(vr.text)+'</p>';
      if(vr.trans)vh+='<p class="verse trans">'+esc(vr.trans)+'</p>';
      return vh;
    }).join('')+'</div>'+
    ((ch.notes&&ch.notes.length)?
      '<div class="notes'+(showNotes?'':' hidden')+'" id="notesBox"><h2>'+t().notes+'</h2><dl>'+
      ch.notes.map(function(nt){return '<div><dt>'+esc(nt.term)+'</dt><dd>'+esc(nt.note)+'</dd></div>';}).join('')+
      '</dl></div>':'')+
    '<nav class="chapter-nav">'+
    (prev?'<a href="'+readUrl(prev.book,prev.ch.n)+'"><span class="dir">\u4e0a\u4e00\u7bc7</span>'+
      '<span class="t">'+esc(prev.book.title)+' '+esc(prev.ch.title)+'</span></a>':'<span></span>')+
    (next?'<a class="next" href="'+readUrl(next.book,next.ch.n)+'"><span class="dir">\u4e0b\u4e00\u7bc7</span>'+
      '<span class="t">'+esc(next.book.title)+' '+esc(next.ch.title)+'</span></a>':'<span></span>')+
    '</nav></div>';
  app.innerHTML=html;
  app.querySelectorAll('.mode-btn[data-mode]').forEach(function(btn){
    btn.addEventListener('click',function(){
      localStorage.setItem('bajia-mode',btn.dataset.mode);readPage(id,chNum,q);});});
  var nb=document.getElementById('notesBtn');
  if(nb)nb.addEventListener('click',function(){
    var box=document.getElementById('notesBox');
    var on=box.classList.toggle('hidden');
    nb.classList.toggle('on',!on);
    localStorage.setItem('bajia-notes',on?'0':'1');});
  app.querySelectorAll('.vnum').forEach(function(el){
    el.addEventListener('click',function(){
      var ref=el.dataset.ref;
      if(navigator.clipboard)navigator.clipboard.writeText('\u300a'+ref.replace(' ','\u300b'));
      toast(t().copied+' '+ref);});});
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
  current=null;sidebarBook=null;setTitle(t().search);setRoute('search');syncSidebar();
  var html='<div class="page"><h1>'+t().search+'</h1>'+searchForm(q);
  if(q){
    var bookHits=[],chHits=[],verseHits=[];
    DATA.books.forEach(function(b){
      if(b.title.indexOf(q)>=0||(b.author&&b.author.indexOf(q)>=0))
        bookHits.push(b);
      b.chapters.forEach(function(c){
        if(c.title.indexOf(q)>=0)chHits.push({book:b,ch:c});
        c.verses.forEach(function(vr){
          if(vr.text.indexOf(q)>=0||(vr.trans&&vr.trans.indexOf(q)>=0))verseHits.push({book:b,ch:c,vr:vr});
        });
      });
    });
    var total=bookHits.length+chHits.length+verseHits.length;
    html+=bookHits.map(function(b){
      var fam=famById(b.family);
      return '<div class="hit">'+
        '<a class="ref" href="#/book/'+b.id+'">'+highlight(b.title,q)+'</a></div>';
    }).join('');
    html+=chHits.map(function(h){
      return '<div class="hit">'+
        '<a class="ref" href="'+readUrl(h.book,h.ch.n)+'">'+
        esc(h.book.title)+' '+highlight(h.ch.title,q)+'</a></div>';
    }).join('');
    html+=verseHits.slice(0,200).map(function(h){
      return '<div class="hit">'+
        '<a class="ref" href="'+readUrl(h.book,h.ch.n,h.vr.n)+'">'+
        esc(refZh(h.book,h.ch.n,h.vr.n))+' '+esc(h.ch.title)+'</a>'+
        '<div class="hit-text">'+highlight(h.vr.text,q)+'</div></div>';
    }).join('');
    if(verseHits.length>200)
      html+='<p class="result-count">'+t().only200+'</p>';
    if(!total)html+='<p class="result-count">'+t().notFound+'</p>';
  }
  app.innerHTML=html+'</div>';bindSearch();
  var inp=document.getElementById('searchInput');if(inp&&!q)inp.focus();
}

function aboutPage(){
  current=null;sidebarBook=null;setTitle(t().about);setRoute('about');syncSidebar();
  app.innerHTML='<div class="page"><h1>'+t().about+'</h1><div class="plain">'+
  DATA.meta.about.map(function(p){return '<p>'+esc(p)+'</p>';}).join('')+
  '</div></div>';
}
applyPrefs();
})();
