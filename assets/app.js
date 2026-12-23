const BASE=document.body.dataset.base;
let IDX=null;
const LANG=document.body.dataset.lang||'zh';const WIKI=LANG=='en'?'en/wiki/':'wiki/';
async function loadIdx(){if(!IDX)IDX=await(await fetch(BASE+(LANG=='en'?'en-search-index.json':'search-index.json'))).json();return IDX}
const inp=document.getElementById('q'),sg=document.getElementById('suggest');
inp.addEventListener('input',async()=>{const v=inp.value.trim();if(!v){sg.style.display='none';return}
 const idx=await loadIdx();const hits=idx.filter(e=>e.t.includes(v)).slice(0,10);
 sg.innerHTML=hits.map(e=>'<a href="'+BASE+WIKI+encodeURIComponent(e.t)+'/">'+e.t+'</a>').join('')||'<a href="'+BASE+WIKI+'Special_Search/?q='+encodeURIComponent(v)+'">'+(LANG=='en'?'Search for ':'搜索“')+v+(LANG=='en'?'':'”')+'</a>';
 sg.style.display='block'});
inp.addEventListener('keydown',async e=>{if(e.key==='Enter'){const v=inp.value.trim();const idx=await loadIdx();
 if(idx.some(x=>x.t===v))location.href=BASE+WIKI+encodeURIComponent(v)+'/';
 else location.href=BASE+WIKI+'Special_Search/?q='+encodeURIComponent(v)}});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))sg.style.display='none'});
