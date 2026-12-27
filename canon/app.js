(function(){
"use strict";
var app=document.getElementById('app');
var DATA=null, seq=[]; // seq: flat available chapters {book,ch}
var prefs={v:localStorage.getItem('canon-v')||'zh', fs:+(localStorage.getItem('canon-fs')||19),
  night:localStorage.getItem('canon-night')==='1'};
function applyPrefs(){
  document.body.classList.toggle('night',prefs.night);
  document.documentElement.style.setProperty('--fs',prefs.fs+'px');
}
document.getElementById('nightBtn').addEventListener('click',function(){
  prefs.night=!prefs.night;localStorage.setItem('canon-night',prefs.night?'1':'0');applyPrefs();
});
applyPrefs();
function esc(s){return String(s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function toast(msg){var t=document.getElementById('toast');t.textContent=msg;
  t.classList.add('show');setTimeout(function(){t.classList.remove('show');},1800);}
function bookById(id){return DATA.books.filter(function(b){return b.id===id;})[0];}
function chapterOf(book,n){return book.chapters.filter(function(c){return c.n===n;})[0];}
function refZh(book,ch,v){return book.zh+' '+ch+(v?':'+v:'');}
function readUrl(book,ch,v,verse){return '#/read/'+book.id+'/'+ch+(v?'?v='+v:'')+(verse?'&verse='+verse:'');}

fetch('data.json').then(function(r){return r.json();}).then(function(d){
  DATA=d;
  DATA.books.forEach(function(b){b.chapters.forEach(function(c){seq.push({book:b,ch:c});});});
  route();
}).catch(function(){app.innerHTML='<p class="loading">经卷未能展开，请刷新。</p>';});

window.addEventListener('hashchange',route);
function route(){
  if(!DATA)return;
  var h=location.hash.replace(/^#\/?/,'');
  var parts=h.split('?'), path=parts[0].split('/').filter(Boolean);
  var q={};(parts[1]||'').split('&').forEach(function(kv){
    var i=kv.indexOf('=');if(i>0)q[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1));});
  window.scrollTo(0,0);
  if(!path.length)return home();
  if(path[0]==='book')return bookPage(path[1]);
  if(path[0]==='read')return readPage(path[1],+path[2],q);
  if(path[0]==='search')return searchPage(q.q||'');
  if(path[0]==='about')return aboutPage();
  if(path[0]==='lexicon')return lexiconPage();
  home();
}

function searchForm(val){
  return '<form class="searchbox" id="searchForm"><input id="searchInput" type="search" '+
    'placeholder="检索经文，或输入引用，如 雾卷 1:3" value="'+esc(val||'')+'" aria-label="检索经文">'+
    '<button type="submit">检索</button></form>'+
    '<p class="search-hint">中、英、古三版同搜；引用可用卷名，如「创世 1:3」「Mist 1:3」</p>';
}
function bindSearch(){
  var f=document.getElementById('searchForm');if(!f)return;
  f.addEventListener('submit',function(e){e.preventDefault();
    var v=document.getElementById('searchInput').value.trim();if(!v)return;
    var ref=parseRef(v);
    if(ref)location.hash=readUrl(ref.book,ref.ch,prefs.v,ref.verse).slice(1);
    else location.hash='/search?q='+encodeURIComponent(v);
  });
}
/* 引用定位：卷名/部名（中英）+ 章[:节] */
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

function home(){document.body.dataset.division='';
  var all=[];seq.forEach(function(s){s.ch.verses.forEach(function(v){
    all.push({book:s.book,ch:s.ch,v:v});});});
  var now=new Date(), day=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
  var pick=all[(now.getFullYear()*372+day)%all.length];
  var html='<section class="hero"><div class="kicker">古 约 · 新 编</div>'+
    '<h1>清心本经</h1><div class="sub">中文通行本 · THE PUREHEART CANON · TSELU-MA</div>'+
    '<div class="rule"></div></section>'+
    '<section class="verse-day"><div class="label">今 日 一 节</div>'+
    '<blockquote>'+esc(pick.v.zh)+'</blockquote>'+
    '<cite><a href="'+readUrl(pick.book,pick.ch.n,'zh',pick.v.n)+'">'+
    esc(refZh(pick.book,pick.ch.n,pick.v.n))+'</a></cite></section>'+
    searchForm('')+
    '<div class="versions">'+
    '<a href="'+readUrl(seq[0].book,seq[0].ch.n,'zh')+'"><span class="v-name">中文通行本</span><span class="v-note">据英译本译出 · 参校镇库本</span></a>'+
    '<a href="'+readUrl(seq[0].book,seq[0].ch.n,'en')+'"><span class="v-name">ENGLISH</span><span class="v-note">The Pureheart Canon</span></a>'+
    '<a href="'+readUrl(seq[0].book,seq[0].ch.n,'anc')+'"><span class="v-name">丘语古语版</span><span class="v-note">Tselu-ma · 转写本</span></a>'+
    '<a href="'+readUrl(seq[0].book,seq[0].ch.n,'par')+'"><span class="v-name">三版对照</span><span class="v-note">中 · 英 · 古</span></a></div>';
  DATA.divisions.forEach(function(div){
    html+='<section class="division '+(div.id==='old'?'old':'new')+'">'+
      '<div class="division-head"><h2>'+esc(div.zh)+'</h2><span class="d-note">'+esc(div.note)+'</span></div>';
    div.parts.forEach(function(part){
      html+='<div class="part"><h3>'+esc(part.zh)+'</h3><p class="p-note">'+esc(part.note)+'</p><div class="books">';
      DATA.books.filter(function(b){return b.part===part.id;}).forEach(function(b){
        var cov=b.chapters.length?('已收录 '+b.chapters.length+' 章'):'卷目';
        html+='<a class="book'+(b.chapters.length?'':' empty')+'" href="#/book/'+b.id+'">'+
          '<span class="b-zh">'+esc(b.zh)+'</span><span class="b-en">'+esc(b.en)+'</span>'+
          '<span class="b-cov">'+cov+'</span></a>';
      });
      html+='</div></div>';
    });
    html+='</section>';
  });
  app.innerHTML=html;bindSearch();
}

function bookPage(id){
  var b=bookById(id);if(!b)return home();
  var div=DATA.divisions.filter(function(d){return d.id===b.division;})[0];
  var part=div.parts.filter(function(p){return p.id===b.part;})[0];
  var html='<div class="read-head"><div class="crumb">'+esc(div.zh)+' · '+esc(part.zh)+'</div>'+
    '<h1>'+esc(b.zh)+'</h1><div class="ch-en">'+esc(b.en)+'</div></div>'+searchForm('');
  if(b.intro)html+='<div class="prose"><p>'+esc(b.intro)+'</p></div>';
  if(b.chapters.length){
    html+='<div class="prose"><h2>章</h2><div class="ch-list">'+
      b.chapters.map(function(c){
        return '<a href="'+readUrl(b,c.n,prefs.v)+'">第'+c.n+'章'+(c.title?' · '+esc(c.title):'')+'</a>';
      }).join('')+'</div></div>';
  }else{
    html+='<div class="prose"><p>本卷经文尚未收入本站，现列卷目于此。</p></div>';
  }
  app.innerHTML=html;bindSearch();
}

var LANGS=[['zh','中文'],['en','English'],['anc','古语'],['par','三版对照']];
function readPage(id,chNum,q){
  var b=bookById(id);if(!b)return home();
  var ch=chapterOf(b,chNum);if(!ch)return bookPage(id);
  var v=q.v||prefs.v;if(!LANGS.some(function(l){return l[0]===v;}))v='zh';
  prefs.v=v;localStorage.setItem('canon-v',v);
  var div=DATA.divisions.filter(function(d){return d.id===b.division;})[0];
  var part=div.parts.filter(function(p){return p.id===b.part;})[0];
  document.body.dataset.division=b.division;
  var idx=seq.findIndex(function(s){return s.book===b&&s.ch===ch;});
  var prev=seq[idx-1],next=seq[idx+1];
  var html='<div class="read-head"><div class="crumb"><a href="#/">目录</a> · '+esc(div.zh)+
    ' · '+esc(part.zh)+' · <a href="#/book/'+b.id+'">'+esc(b.zh)+'</a></div>'+
    '<h1>'+esc(b.zh)+' 第'+ch.n+'章</h1>'+
    (ch.title?'<div class="ch-en">'+esc(ch.title)+(ch.titleEn?' · '+esc(ch.titleEn):'')+'</div>':'')+'</div>';
  html+='<div class="toolbar">'+LANGS.map(function(l){
      return '<button data-v="'+l[0]+'" class="'+(v===l[0]?'on':'')+'">'+l[1]+'</button>';
    }).join('')+'<span class="sep"></span>'+
    '<button id="fsDown" aria-label="减小字号">A−</button><button id="fsUp" aria-label="增大字号">A+</button></div>';
  if(v==='par'){
    html+='<div class="parallel"><div class="p-row p-head"><div class="cell">中文通行本</div>'+
      '<div class="cell">ENGLISH</div><div class="cell">丘语古语版</div></div>'+
      ch.verses.map(function(vr){
        return '<div class="p-row" id="v'+vr.n+'">'+
          '<div class="cell cell-zh"><span class="lang">中</span><span class="vnum" data-ref="'+
            esc(refZh(b,ch.n,vr.n))+'">'+vr.n+'</span>'+esc(vr.zh)+'</div>'+
          '<div class="cell cell-en"><span class="lang">EN</span>'+esc(vr.en)+'</div>'+
          '<div class="cell cell-anc"><span class="lang">古</span><span class="anc">'+esc(vr.anc)+'</span></div></div>';
      }).join('')+'</div>';
  }else{
    html+='<div class="verses lang-'+v+'">'+ch.verses.map(function(vr){
      var txt=v==='anc'?'<span class="anc">'+esc(vr.anc)+'</span>':esc(vr[v]);
      return '<p class="verse" id="v'+vr.n+'"><span class="vnum" data-ref="'+
        esc(refZh(b,ch.n,vr.n))+'" title="点按复制引用">'+vr.n+'</span>'+txt+'</p>';
    }).join('')+'</div>';
  }
  html+='<nav class="chapter-nav">'+
    (prev?'<a href="'+readUrl(prev.book,prev.ch.n,v)+'">← '+esc(prev.book.zh)+' 第'+prev.ch.n+'章</a>':'<span></span>')+
    (next?'<a href="'+readUrl(next.book,next.ch.n,v)+'">'+esc(next.book.zh)+' 第'+next.ch.n+'章 →</a>':'<span></span>')+
    '</nav>';
  app.innerHTML=html;
  app.querySelectorAll('.toolbar button[data-v]').forEach(function(btn){
    btn.addEventListener('click',function(){
      location.hash=readUrl(b,ch.n,btn.dataset.v).slice(1);});});
  document.getElementById('fsDown').addEventListener('click',function(){setFs(-1);});
  document.getElementById('fsUp').addEventListener('click',function(){setFs(1);});
  app.querySelectorAll('.vnum').forEach(function(el){
    el.addEventListener('click',function(){
      var ref=el.dataset.ref;
      if(navigator.clipboard)navigator.clipboard.writeText('《清心本经》'+ref);
      toast('已复制引用：'+ref);});});
  if(q.verse){
    var target=document.getElementById('v'+q.verse);
    if(target){target.scrollIntoView({block:'center'});target.classList.add('flash');}
  }
}
function setFs(d){prefs.fs=Math.min(26,Math.max(15,prefs.fs+d));
  localStorage.setItem('canon-fs',prefs.fs);applyPrefs();}

function highlight(text,q){
  var i=text.toLowerCase().indexOf(q.toLowerCase());if(i<0)return esc(text);
  return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>'+esc(text.slice(i+q.length));
}
function searchPage(q){
  var html='<div class="read-head"><h1>检索</h1></div>'+searchForm(q);
  if(q){
    var hits=[];
    seq.forEach(function(s){s.ch.verses.forEach(function(vr){
      ['zh','en','anc'].forEach(function(lang){
        if(vr[lang].toLowerCase().indexOf(q.toLowerCase())>=0)
          hits.push({book:s.book,ch:s.ch,vr:vr,lang:lang});
      });});});
    html+='<div class="prose results"><p>「'+esc(q)+'」共 '+hits.length+' 处</p>'+
      hits.map(function(h){
        var langName={zh:'中文',en:'English',anc:'古语'}[h.lang];
        return '<div class="hit lang-'+h.lang+'"><a class="ref" href="'+readUrl(h.book,h.ch.n,h.lang,h.vr.n)+'">'+
          esc(refZh(h.book,h.ch.n,h.vr.n))+' · '+langName+'</a><div>'+
          highlight(h.vr[h.lang],q)+'</div></div>';
      }).join('')+'</div>';
  }
  app.innerHTML=html;bindSearch();
}

function aboutPage(){
  app.innerHTML='<div class="read-head"><h1>关于译本</h1></div><div class="prose">'+
  '<p>《清心本经》原语为清国古语，即丘语，原名转写 <i>Tselu-ma</i>，意为「所托付的活物之书」。全经分古约与新编两大部：古约收创世、守种、律例、诗颂四部，口传层可溯至丘历以前，语言晦涩，古语残词保留，意象先行；新编收先知、末卷两部及别卷书信、记事与讲授，纪年明确，句子完整，魔法退入制度与日常。六部共三十一卷，别卷四种附于新编之后。</p>'+
  '<h2>三版</h2><p>本站并列三版。丘语古语版为转写本，唱段与应答的标记改为分章分节，词形与句法见<a href="#/lexicon">丘语词表</a>。英译本 <i>The Pureheart Canon</i> 分章分节，补主语与时态，残词音译保留。中文通行本据英译本译出，参校典城总书库镇库本，代词与连接词显形，故读来留有转译的痕迹。</p>'+
  '<h2>引用</h2><p>引用作「雾卷 1:3」一类格式，卷名中英皆可，如「创世 1:3」「Mist 1:3」。阅读页点按节号，可复制该节引用。</p>'+
  '<h2>收录</h2><p>本站经文随汇校进度逐章收入。目录中列有卷目而未注章数者，其经文尚未收入本站。</p>'+
  '<p>清心本经译经会</p></div>';
}
function lexiconPage(){
  var items=Object.keys(DATA.lexicon).sort().map(function(k){
    return '<div><b>'+esc(k)+'</b>　'+esc(DATA.lexicon[k])+'</div>';}).join('');
  app.innerHTML='<div class="read-head"><h1>丘语词表</h1>'+
    '<div class="ch-en">话题在前，宾语在动词前；否定 mu-，复数 -ri，领属 -n；ti 处所，ru 方向，pan 来源，ke 因为，a 于是，lo 看哪</div></div>'+
    '<div class="lex">'+items+'</div>';
}
})();
