'use strict';
var D=null, ver=localStorage.getItem('qx-ver')||'orig';
var fs=parseFloat(localStorage.getItem('qx-fs')||'1');
if(localStorage.getItem('qx-night')==='1')document.documentElement.dataset.theme='dark';
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function $(id){return document.getElementById(id)}
function applyFs(){document.documentElement.style.setProperty('--read-scale',fs)}
applyFs();
function toast(m){var t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(function(){t.classList.remove('show')},1600)}
function seg(){document.querySelectorAll('#verSeg button').forEach(function(b){b.classList.toggle('on',b.dataset.v===ver)})}
document.querySelectorAll('#verSeg button').forEach(function(b){b.onclick=function(){ver=b.dataset.v;localStorage.setItem('qx-ver',ver);seg();route()}});
$('fsUp').onclick=function(){fs=Math.min(1.4,fs+0.1);localStorage.setItem('qx-fs',fs);applyFs()};
$('fsDown').onclick=function(){fs=Math.max(0.8,fs-0.1);localStorage.setItem('qx-fs',fs);applyFs()};
function night(e){if(e)e.preventDefault();var d=document.documentElement.dataset.theme==='dark';document.documentElement.dataset.theme=d?'':'dark';localStorage.setItem('qx-night',d?'0':'1')}
$('nightBtn').onclick=night;$('tabNight').onclick=night;
function drawer(open){document.body.classList.toggle('drawer-open',open);$('scrim').classList.toggle('show',open)}
$('drawerBtn').onclick=function(){drawer(true)};
$('sideClose').onclick=function(){drawer(false)};
$('scrim').onclick=function(){drawer(false)};
$('tabDir').onclick=function(e){e.preventDefault();drawer(true)};
$('searchForm').onsubmit=function(e){e.preventDefault();location.hash='#/search?q='+encodeURIComponent($('searchInput').value.trim())};
function sideNav(cur){
 var h='';
 D.parts.forEach(function(p){
  h+='<div class="side-div">'+p+'</div>';
  D.chapters.forEach(function(c,i){if(c.part!==p)return;
   h+='<div class="side-book"><a class="side-book-btn'+(i===cur?' on':'')+'" href="#/read/'+i+'">'+c.title+'</a></div>'});
 });
 $('sideNav').innerHTML=h;
 document.querySelectorAll('#sideNav a').forEach(function(a){a.onclick=function(){drawer(false)}});
}
function home(){
 sideNav(-1);
 var last=localStorage.getItem('qx-last');
 var h='<div class="page"><h1 class="home-title">清墟经</h1><div class="home-intro">'
 +'<p>成书不详，作者不详。原典心八篇、神七篇、清墟三篇，后加帝王问十篇、百家问八篇、杂说五篇，共四十一篇。</p>'
 +'<p>左经右数。清墟象数占天地之变，清墟经识万事万物，修心修灵。心清而不灭，道明而自然。</p></div>'
 +'<div class="home-actions"><a class="start-btn" href="#/read/0">开始阅读</a>'
 +(last!==null&&D.chapters[+last]?'<a class="continue-btn" href="#/read/'+last+'">继续阅读 '+D.chapters[+last].title+'</a>':'')
 +'</div>';
 D.parts.forEach(function(p){
  h+='<h2>'+p+'</h2><div class="book-list">';
  D.chapters.forEach(function(c,i){if(c.part!==p)return;
   h+='<a href="#/read/'+i+'"><span>'+c.title+'</span><span class="chev">›</span></a>'});
  h+='</div>';
 });
 h+='<p style="margin-top:28px"><a href="../">守灵夜百科</a></p></div>';
 $('app').innerHTML=h;window.scrollTo(0,0);
}
function read(i){
 var c=D.chapters[i];if(!c){home();return}
 sideNav(i);localStorage.setItem('qx-last',i);
 var h='<div class="page read-page"><div class="read-head"><div class="read-part">'+c.part+'</div><h1>'+c.title+'</h1></div>';
 c.paras.forEach(function(p,j){
  if(ver==='orig')h+='<p class="verse">'+esc(p)+'</p>';
  else if(ver==='trans')h+='<p class="verse">'+esc(c.trans[j])+'</p>';
  else h+='<p class="verse">'+esc(p)+'</p><p class="verse trans-verse">'+esc(c.trans[j])+'</p>';
 });
 if(c.notes&&c.notes.length){
  h+='<h2 class="notes-h">注释</h2><dl class="notes">';
  c.notes.forEach(function(n){h+='<dt>'+esc(n[0])+'</dt><dd>'+esc(n[1])+'</dd>'});
  h+='</dl>';
 }
 h+='<div class="prev-next">'
 +(i>0?'<a class="continue-btn" href="#/read/'+(i-1)+'">上一篇 '+D.chapters[i-1].title+'</a>':'<span></span>')
 +(i<D.chapters.length-1?'<a class="continue-btn" href="#/read/'+(i+1)+'">下一篇 '+D.chapters[i+1].title+'</a>':'')
 +'</div></div>';
 $('app').innerHTML=h;window.scrollTo(0,0);
}
function search(q){
 sideNav(-1);
 var h='<div class="page"><h1 class="home-title">搜索</h1>'
 +'<form class="top-search" id="sForm" style="max-width:none;margin-bottom:18px"><input id="sInput" type="search" placeholder="搜索原文" value="'+esc(q||'')+'"><button type="submit">搜索</button></form>';
 if(q){
  var n=0;
  D.chapters.forEach(function(c,i){
   c.paras.forEach(function(p,j){
    if(p.indexOf(q)>-1||c.trans[j].indexOf(q)>-1){n++;
     h+='<div class="search-hit"><a href="#/read/'+i+'">'+c.part+' '+c.title+'</a><p>'+esc(p)+'</p></div>'}
   });
  });
  if(!n)h+='<p>没有找到。</p>';
 }
 h+='</div>';$('app').innerHTML=h;
 $('sForm').onsubmit=function(e){e.preventDefault();location.hash='#/search?q='+encodeURIComponent($('sInput').value.trim())};
}
function route(){
 if(!D)return;seg();
 var hash=location.hash||'#/';
 var m=hash.match(/^#\/read\/(\d+)/);
 if(m){read(+m[1]);return}
 if(hash.indexOf('#/search')===0){
  var q='';var mm=hash.match(/[?&]q=([^&]*)/);if(mm)q=decodeURIComponent(mm[1]);
  search(q);return;
 }
 home();
}
window.addEventListener('hashchange',route);
fetch('data.json?v=20261228qx1').then(function(r){return r.json()}).then(function(d){D=d;route()})
 .catch(function(){$('app').innerHTML='<div class="loading">载入失败，请刷新。</div>'});
