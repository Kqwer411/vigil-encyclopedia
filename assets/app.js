const BASE=document.body.dataset.base;
let IDX=null;
async function loadIdx(){if(!IDX)IDX=await(await fetch(BASE+'search-index.json')).json();return IDX}
const inp=document.getElementById('q'),sg=document.getElementById('suggest');
inp.addEventListener('input',async()=>{const v=inp.value.trim();if(!v){sg.style.display='none';return}
 const idx=await loadIdx();const hits=idx.filter(e=>e.t.includes(v)).slice(0,10);
 sg.innerHTML=hits.map(e=>'<a href="'+BASE+'wiki/'+encodeURIComponent(e.t)+'/">'+e.t+'</a>').join('')||'<a href="'+BASE+'wiki/Special_Search/?q='+encodeURIComponent(v)+'">搜索“'+v+'”</a>';
 sg.style.display='block'});
inp.addEventListener('keydown',async e=>{if(e.key==='Enter'){const v=inp.value.trim();const idx=await loadIdx();
 if(idx.some(x=>x.t===v))location.href=BASE+'wiki/'+encodeURIComponent(v)+'/';
 else location.href=BASE+'wiki/Special_Search/?q='+encodeURIComponent(v)}});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))sg.style.display='none'});
