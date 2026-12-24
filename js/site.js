(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- responsive image helpers ---------- */
function widthsOf(el){return String(el.dataset.widths).split(',').map(Number)}
function url(key,w){return (key.indexOf('/')<0?'img/kitchen/':'')+key+'-'+w+'.jpg'}
function srcsetOf(key,ws){return ws.map(function(w){return url(key,w)+' '+w+'w'}).join(', ')}
function pickW(ws,need){for(var i=0;i<ws.length;i++){if(ws[i]>=need)return ws[i]}return ws[ws.length-1]}
function mkImg(key,ws,w,h,alt,sizes,lazy){
  var i=new Image();i.srcset=srcsetOf(key,ws);i.sizes=sizes;i.src=url(key,ws[Math.min(1,ws.length-1)]);
  i.width=w;i.height=h;i.alt=alt||'';i.decoding='async';if(lazy!==false)i.loading='lazy';return i;
}

/* ---------- top bar ---------- */
var bar=$('#bar'),prog=$('#progress');
var mobileCover=function(){return window.matchMedia('(orientation:portrait) and (max-width:900px)').matches};
function onScroll(){
  var y=window.scrollY||0,h=document.documentElement.scrollHeight-innerHeight;
  bar.classList.toggle('is-solid',y>innerHeight*0.7);
  bar.classList.toggle('is-light',mobileCover()&&y<=innerHeight*0.7);
  prog.style.width=(h>0?Math.min(100,y/h*100):0)+'%';
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();

/* ---------- cover: wipe to reveal ---------- */
var cv=$('#wipe'),ctx=cv.getContext('2d'),after=$('#coverAfter'),stage=$('#stage');
var h1a=$('#h1a'),sub=$('#coverSub'),skip=$('#skip'),cue=$('#scrollcue');
var done=false,drawing=false,last=null,dpr=1,beforeImg=null,W=0,H=0,brush=60,probeT=0,curSet=null;
var COVER={
  wide:{key:'cover-wide',ws:[900,1470]},
  sq:{key:'cover-sq',ws:[700,1200,1470]}
};
function setup(){
  var m=mobileCover(),cfg=m?COVER.sq:COVER.wide;
  dpr=Math.min(window.devicePixelRatio||1,2);
  var cw=Math.round(stage.clientWidth*dpr),ch=Math.round(stage.clientHeight*dpr);
  if(curSet===cfg&&W===cw&&H===ch&&beforeImg)return;
  curSet=cfg;W=cw;H=ch;cv.width=W;cv.height=H;brush=Math.max(46,Math.min(W,H)*0.09);
  var w=pickW(cfg.ws,Math.max(W,cfg.ws[0]));
  after.src=url(cfg.key+'-after',w);
  var img=new Image();img.onload=function(){beforeImg=img;if(!done)drawCover(img)};img.src=url(cfg.key+'-before',w);
}
function drawCover(img){
  var iw=img.naturalWidth,ih=img.naturalHeight,s=Math.max(W/iw,H/ih),dw=iw*s,dh=ih*s;
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);
  ctx.drawImage(img,(W-dw)/2,(H-dh)/2,dw,dh);
}
function pt(e){var r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*dpr,y:(e.clientY-r.top)*dpr}}
function stroke(a,b,w){
  ctx.globalCompositeOperation='destination-out';ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=w||brush;
  ctx.shadowColor='#000';ctx.shadowBlur=(w||brush)*0.35;
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x+0.01,b.y+0.01);ctx.stroke();ctx.shadowBlur=0;
}
function revealed(){
  var sw=48,sh=Math.max(24,Math.round(48*H/W)),t=document.createElement('canvas');t.width=sw;t.height=sh;
  var c=t.getContext('2d');c.drawImage(cv,0,0,sw,sh);
  var d=c.getImageData(0,0,sw,sh).data,n=0;for(var i=3;i<d.length;i+=4){if(d[i]<40)n++}
  return n/(sw*sh);
}
function finish(){
  if(done)return;done=true;
  cv.classList.add('is-done');skip.hidden=true;cue.classList.add('on');
  h1a.classList.add('out');
  setTimeout(function(){h1a.textContent='Same glass. Spotless.';sub.textContent='Oven door, open. Now the whole kitchen.';sub.style.opacity=1;h1a.classList.remove('out')},450);
}
function probe(){clearTimeout(probeT);probeT=setTimeout(function(){if(!done&&revealed()>0.5)finish()},120)}
cv.addEventListener('pointerdown',function(e){if(done)return;drawing=true;last=pt(e);cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';stroke(last,last);sub.style.opacity=0});
cv.addEventListener('pointermove',function(e){if(!drawing||done)return;var p=pt(e);stroke(last,p);last=p;probe()});
['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){drawing=false;cv.style.cursor='';probe()})});
function toRooms(){$('#scope').scrollIntoView({behavior:reduce?'auto':'smooth'})}
skip.addEventListener('click',function(){finish();toRooms()});
cue.addEventListener('click',function(e){e.preventDefault();toRooms()});
function demo(){
  if(reduce||done)return;
  var t0=null,dur=1500,x0=W*0.12,x1=W*0.88,prev={x:x0,y:H*0.5};
  var path=function(u){return {x:x0+(x1-x0)*u,y:H*(0.5+0.08*Math.sin(u*Math.PI*3))}};
  (function step(ts){
    if(done||drawing)return;if(!t0)t0=ts;var u=Math.min(1,(ts-t0)/dur),p=path(u);
    stroke(prev,p,brush*0.9);prev=p;if(u<1)requestAnimationFrame(step);
  })(performance.now());
}
var resizeT=0;
addEventListener('resize',function(){clearTimeout(resizeT);resizeT=setTimeout(function(){if(!done){beforeImg=null;setup()}},250)});
setup();
(function waitDemo(){var tries=0;(function t(){if(beforeImg){setTimeout(demo,700)}else if(tries++<60){setTimeout(t,100)}})()})();

/* ---------- hero + gallery images (responsive, lazy) ---------- */
var hero=$('#heroImg');
(function(){
  var ws=widthsOf(hero);hero.srcset=srcsetOf(hero.dataset.key,ws);hero.sizes='(min-width:1700px) 1600px, 100vw';
  hero.src=url(hero.dataset.key,ws[1]);hero.width=+hero.dataset.w;hero.height=+hero.dataset.h;hero.loading='lazy';hero.decoding='async';
})();
$$('.strip img').forEach(function(im){
  var ws=widthsOf(im),w=+im.dataset.w,h=+im.dataset.h,ar=w/h;
  var vh=innerHeight,hh=innerWidth<=640?Math.min(vh*0.62,520):Math.min(vh*0.72,640);
  im.srcset=srcsetOf(im.dataset.key,ws);im.sizes=Math.round(hh*ar)+'px';
  im.src=url(im.dataset.key,ws[Math.min(1,ws.length-1)]);im.width=w;im.height=h;im.loading='lazy';im.decoding='async';
});

/* ---------- compare: slider + toggle ---------- */
function openCmp(el,i){
  var ws=widthsOf(el),aws=el.dataset.aws?el.dataset.aws.split(',').map(Number):ws;
  openLb([{key:el.dataset.before,ws:ws,cap:'Before',alt:el.dataset.altBefore,w:+el.dataset.w,h:+el.dataset.h},
          {key:el.dataset.after,ws:aws,cap:'After',alt:el.dataset.altAfter,w:+el.dataset.aw||+el.dataset.w,h:+el.dataset.ah||+el.dataset.h}],i||0,true);
}
$$('.cmp').forEach(function(el){
  var w=+el.dataset.w,h=+el.dataset.h,ws=widthsOf(el),mode=el.dataset.mode;
  /* wrapper keeps the controls OUTSIDE the photo */
  var wrap=document.createElement('div');wrap.className='cmpwrap'+(el.parentNode.classList.contains('flip')?'':'');
  wrap.style.setProperty('--ar',(w/h).toFixed(4));if(w>h)wrap.classList.add('land');
  el.parentNode.insertBefore(wrap,el);wrap.appendChild(el);
  var bar=document.createElement('div');bar.className='cmpbar';wrap.appendChild(bar);
  var fb=document.createElement('button');fb.type='button';fb.className='fsbtn';fb.setAttribute('aria-label','View full screen');fb.innerHTML='<span aria-hidden="true">⤢</span><b>Full screen</b>';
  var sizes=Math.max(300,Math.round(Math.min(wrap.clientWidth||innerWidth,92*innerHeight/100*(w/h))))+'px';
  var aws=el.dataset.aws?el.dataset.aws.split(',').map(Number):ws,aw=+el.dataset.aw||w,ah=+el.dataset.ah||h;
  var ia=mkImg(el.dataset.after,aws,aw,ah,el.dataset.altAfter,sizes),ib=mkImg(el.dataset.before,ws,w,h,el.dataset.altBefore,sizes);
  if(mode==='slider'){
    var top=document.createElement('div');top.className='cmp__top';top.appendChild(ib);
    var hd=document.createElement('div');hd.className='cmp__handle';
    var tb=document.createElement('span');tb.className='cmp__tag cmp__tag--b';tb.textContent='Before';
    var ta=document.createElement('span');ta.className='cmp__tag cmp__tag--a';ta.textContent='After';
    [ia,top,hd,tb,ta].forEach(function(n){el.appendChild(n)});
    var hint=document.createElement('span');hint.className='cmpbar__hint';hint.textContent='Drag the handle';bar.appendChild(hint);bar.appendChild(fb);
    el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-label','Before and after slider');el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100');
    var pos=50;
    var setPos=function(p){pos=Math.max(0,Math.min(100,p));el.style.setProperty('--pos',pos+'%');el.setAttribute('aria-valuenow',Math.round(pos));tb.style.opacity=pos<14?0:1;ta.style.opacity=pos>86?0:1};
    var fromEvent=function(e){var r=el.getBoundingClientRect();setPos((e.clientX-r.left)/r.width*100)};
    var drag=false,sx=0,sy=0,decided=false,horiz=false;
    el.addEventListener('pointerdown',function(e){
      drag=true;decided=false;sx=e.clientX;sy=e.clientY;
      if(e.pointerType==='mouse'){el.setPointerCapture(e.pointerId);fromEvent(e);decided=true;horiz=true}
    });
    el.addEventListener('pointermove',function(e){
      if(!drag)return;
      if(!decided){var dx=Math.abs(e.clientX-sx),dy=Math.abs(e.clientY-sy);if(dx<6&&dy<6)return;decided=true;horiz=dx>=dy;if(horiz){try{el.setPointerCapture(e.pointerId)}catch(_){}}}
      if(horiz)fromEvent(e);
    });
    var end=function(){drag=false};
    el.addEventListener('pointerup',function(e){if(drag&&!decided)fromEvent(e);end()});
    el.addEventListener('pointercancel',end);
    el.addEventListener('keydown',function(e){
      if(e.key==='ArrowLeft'){setPos(pos-5);e.preventDefault()}else if(e.key==='ArrowRight'){setPos(pos+5);e.preventDefault()}
      else if(e.key==='Home'){setPos(0);e.preventDefault()}else if(e.key==='End'){setPos(100);e.preventDefault()}
    });
    fb.addEventListener('click',function(){openCmp(el,pos>50?0:1)});
    setPos(50);
    var io=new IntersectionObserver(function(en){
      if(!en[0].isIntersecting)return;io.disconnect();if(reduce)return;
      var t0=null;setPos(96);
      (function s(ts){if(drag)return;if(!t0)t0=ts;var u=Math.min(1,(ts-t0)/1300),k=1-Math.pow(1-u,3);setPos(96-46*k);if(u<1)requestAnimationFrame(s)})(performance.now());
    },{threshold:.55});
    io.observe(el);
  }else{
    /* toggle: one whole photo at a time (two-up on wide screens for tall photos) */
    var seg=document.createElement('div');seg.className='seg';seg.setAttribute('role','group');seg.setAttribute('aria-label','Choose photo');
    seg.innerHTML='<button type="button" data-which="before" aria-pressed="true">Before</button><button type="button" data-which="after" aria-pressed="false">After</button>';
    bar.appendChild(seg);bar.appendChild(fb);
    [ib,ia].forEach(function(n){el.appendChild(n)});
    ib.classList.add('on');
    var cur='before';
    if(w<h&&window.matchMedia('(min-width:900px)').matches){
      wrap.classList.add('twoup');el.classList.add('twoup');
      var t1=document.createElement('span');t1.className='cmp__tag cmp__tag--b';t1.textContent='Before';
      var t2=document.createElement('span');t2.className='cmp__tag cmp__tag--a';t2.textContent='After';
      el.appendChild(t1);el.appendChild(t2);
      ib.addEventListener('click',function(){openCmp(el,0)});ia.addEventListener('click',function(){openCmp(el,1)});
    }
    var show=function(which){cur=which;ib.classList.toggle('on',which==='before');ia.classList.toggle('on',which==='after');
      $$('button',seg).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.which===which?'true':'false')})};
    seg.addEventListener('click',function(e){var b=e.target.closest('button');if(b)show(b.dataset.which)});
    el.addEventListener('click',function(){if(el.classList.contains('twoup'))return;openCmp(el,cur==='before'?0:1)});
    fb.addEventListener('click',function(){openCmp(el,cur==='before'?0:1)});
    el.tabIndex=0;el.addEventListener('keydown',function(e){
      if(e.key==='ArrowLeft'){show('before');e.preventDefault()}else if(e.key==='ArrowRight'){show('after');e.preventDefault()}
      else if(e.key==='Enter'||e.key===' '){openCmp(el,cur==='before'?0:1);e.preventDefault()}});
  }
});

/* ---------- galleries, rows, features ---------- */
function itemOf(im){return {key:im.dataset.key,ws:widthsOf(im),alt:im.alt,cap:'',w:+im.dataset.w,h:+im.dataset.h}}
function strip(s){
  var ctl=s.parentNode.querySelector('.strip__ctl'),c=$('.count',ctl),imgs=$$('img',s);
  function cur(){var mid=s.scrollLeft+s.clientWidth/2,best=0,bd=1e9;imgs.forEach(function(im,i){var d=Math.abs(im.offsetLeft+im.offsetWidth/2-mid);if(d<bd){bd=d;best=i}});return best}
  function upd(){c.textContent=(cur()+1)+' / '+imgs.length}
  s.addEventListener('scroll',function(){requestAnimationFrame(upd)},{passive:true});
  function go(d){var i=Math.max(0,Math.min(imgs.length-1,cur()+d));imgs[i].scrollIntoView({behavior:reduce?'auto':'smooth',inline:'center',block:'nearest'})}
  $$('.arrow',ctl).forEach(function(b){b.addEventListener('click',function(){go(+b.dataset.dir)})});
  s.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){go(1);e.preventDefault()}if(e.key==='ArrowLeft'){go(-1);e.preventDefault()}});
  var list=imgs.map(itemOf);
  imgs.forEach(function(im,i){im.addEventListener('click',function(){openLb(list,i,false)})});
  upd();
}
$$('.strip').forEach(function(s){strip(s)});
/* strip photos: sized by height; lazy; responsive */
$$('.strip img').forEach(function(im){
  var ws=widthsOf(im),w=+im.dataset.w,h=+im.dataset.h,ar=w/h;
  var vh=innerHeight,hh=innerWidth<=640?Math.min(vh*0.62,520):Math.min(vh*0.72,640);
  im.srcset=srcsetOf(im.dataset.key,ws);im.sizes=Math.round(hh*ar)+'px';
  im.src=url(im.dataset.key,ws[Math.min(1,ws.length-1)]);im.width=w;im.height=h;im.loading='lazy';im.decoding='async';
});
/* rows (tall photos side by side) and single features */
$$('.row').forEach(function(r){
  var ims=$$('img',r),sum=0;
  ims.forEach(function(im){var w=+im.dataset.w,h=+im.dataset.h;im.width=w;im.height=h;sum+=w/h});
  r.style.setProperty('--sum',sum.toFixed(3));
  var list=ims.map(itemOf);
  ims.forEach(function(im,i){
    var ws=widthsOf(im),ar=im.dataset.w/im.dataset.h;
    im.srcset=srcsetOf(im.dataset.key,ws);im.src=url(im.dataset.key,ws[Math.min(1,ws.length-1)]);im.loading='lazy';im.decoding='async';
    var share=innerWidth<640?(r.classList.contains('row--wide')?1:0.5):ar/sum;
    var cw=Math.min(r.clientWidth||innerWidth,0.88*innerHeight*sum+14*ims.length);
    im.sizes=Math.max(300,Math.round(cw*share))+'px';
    im.addEventListener('click',function(){openLb(list,i,false)});
  });
});
$$('.feature img').forEach(function(im){
  var ws=widthsOf(im),w=+im.dataset.w,h=+im.dataset.h;
  im.width=w;im.height=h;im.style.setProperty('--ar',(w/h).toFixed(4));if(w>h)im.classList.add('land');
  im.srcset=srcsetOf(im.dataset.key,ws);im.sizes=Math.round(Math.min(innerWidth,0.88*innerHeight*w/h,1400))+'px';
  im.src=url(im.dataset.key,ws[Math.min(1,ws.length-1)]);im.loading='lazy';im.decoding='async';
  im.addEventListener('click',function(){openLb([itemOf(im)],0,false)});
});
hero.addEventListener('click',function(){openLb([itemOf(hero)],0,false)});

/* ---------- lightbox: whole photo, fitted to the screen; optional zoom ---------- */
var lb=$('#lb'),lbImg=$('#lbImg'),lbCap=$('#lbCap'),lbSc=$('#lbScroll'),lbSeg=$('#lbSeg'),lbP=$('#lbP'),lbN=$('#lbN'),lbZ=$('#lbZ');
var items=[],idx=0,opener=null,cmpMode=false,zoomed=false,curSrc='';
function geom(){
  var it=items[idx],sw=lbSc.clientWidth,sh=lbSc.clientHeight,ar=it.w/it.h;
  var fw=Math.min(sw,sh*ar),dpr=window.devicePixelRatio||1;
  var zw=Math.min(it.w,fw*4);
  return {sw:sw,sh:sh,ar:ar,fw:fw,fh:fw/ar,zw:zw,canZoom:zw>fw*1.25,dpr:dpr};
}
function setSrc(w){                       /* smallest variant that is still sharp at this size */
  var it=items[idx],g=geom(),need=(w||g.fw)*g.dpr,vw=pickW(it.ws,need),u=url(it.key,vw);
  if(u===curSrc)return;
  var cur=idx,pre=new Image();
  pre.onload=function(){if(cur===idx&&!lb.hidden){lbImg.src=u;curSrc=u}};pre.src=u;
}
function layout(){
  var it=items[idx],g=geom();
  lbZ.hidden=!g.canZoom;
  if(!g.canZoom&&zoomed)zoomed=false;
  lbSc.classList.toggle('zoom',zoomed);lbZ.setAttribute('aria-pressed',zoomed?'true':'false');
  lbZ.querySelector('b').textContent=zoomed?'Fit':'Zoom';lbZ.firstChild.textContent=zoomed?'－':'＋';
  if(zoomed){lbImg.style.width=Math.round(g.zw)+'px';lbImg.style.height=Math.round(g.zw/g.ar)+'px';setSrc(g.zw)}
  else{lbImg.style.width='';lbImg.style.height='';setSrc(g.fw)}
}
function show(){
  var it=items[idx];lbImg.alt=it.alt||'';zoomed=false;lbSc.scrollLeft=lbSc.scrollTop=0;
  var g=geom(),u0=url(it.key,pickW(it.ws,g.fw*g.dpr));curSrc=u0;lbImg.src=u0;
  lbSeg.hidden=!cmpMode;lbCap.style.display=cmpMode?'none':'';
  lbP.style.visibility=lbN.style.visibility=(!cmpMode&&items.length>1)?'visible':'hidden';
  if(cmpMode){$$('button',lbSeg).forEach(function(b){b.setAttribute('aria-pressed',(+b.dataset.i===idx)?'true':'false')})}
  else lbCap.textContent=items.length>1?(idx+1)+' / '+items.length:'';
  layout();
}
function zoomAt(on,cx,cy){
  var g=geom();if(!g.canZoom&&on)return;
  var fx=.5,fy=.5;
  if(cx!=null){var r=lbSc.getBoundingClientRect(),ox=(g.sw-g.fw)/2,oy=(g.sh-g.fh)/2;
    fx=Math.max(0,Math.min(1,(cx-r.left-ox)/g.fw));fy=Math.max(0,Math.min(1,(cy-r.top-oy)/g.fh))}
  zoomed=on;layout();
  if(on){lbSc.scrollLeft=fx*g.zw-g.sw/2+Math.max(0,(g.sw-g.zw)/2)*0;lbSc.scrollTop=fy*(g.zw/g.ar)-g.sh/2}
  else{lbSc.scrollLeft=lbSc.scrollTop=0}
}
function openLb(list,i,cmp){items=list;idx=i;cmpMode=!!cmp;opener=document.activeElement;lb.hidden=false;document.body.style.overflow='hidden';show();$('#lbX').focus()}
function closeLb(){lb.hidden=true;document.body.style.overflow='';lbImg.removeAttribute('src');curSrc='';zoomed=false;if(opener&&opener.focus)opener.focus()}
function nav(d){if(items.length<2)return;idx=(idx+d+items.length)%items.length;show()}
$('#lbX').addEventListener('click',closeLb);lbP.addEventListener('click',function(){nav(-1)});lbN.addEventListener('click',function(){nav(1)});
lbZ.addEventListener('click',function(){zoomAt(!zoomed)});
lbSeg.addEventListener('click',function(e){var b=e.target.closest('button');if(b){idx=+b.dataset.i;show()}});
addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')closeLb();if(e.key==='ArrowRight')nav(1);if(e.key==='ArrowLeft')nav(-1);if(e.key==='+'||e.key==='=')zoomAt(true);if(e.key==='-')zoomAt(false)});
/* double-tap / double-click to zoom; drag to move around with a mouse */
var lastTap=0,lastX=0,lastY=0,pan=null;
lbSc.addEventListener('pointerdown',function(e){
  var now=Date.now();
  if(now-lastTap<320&&Math.abs(e.clientX-lastX)<28&&Math.abs(e.clientY-lastY)<28){zoomAt(!zoomed,e.clientX,e.clientY);lastTap=0;return}
  lastTap=now;lastX=e.clientX;lastY=e.clientY;
  if(zoomed&&e.pointerType==='mouse'){pan={x:e.clientX,y:e.clientY,l:lbSc.scrollLeft,t:lbSc.scrollTop};lbSc.setPointerCapture(e.pointerId);lbSc.classList.add('grab')}
});
lbSc.addEventListener('pointermove',function(e){if(pan){lbSc.scrollLeft=pan.l-(e.clientX-pan.x);lbSc.scrollTop=pan.t-(e.clientY-pan.y)}});
['pointerup','pointercancel'].forEach(function(n){lbSc.addEventListener(n,function(){pan=null;lbSc.classList.remove('grab')})});
var lbRt=0;
function lbResize(){if(lb.hidden)return;clearTimeout(lbRt);lbRt=setTimeout(function(){layout()},120)}
addEventListener('resize',lbResize);addEventListener('orientationchange',lbResize);
if(window.visualViewport)visualViewport.addEventListener('resize',lbResize);

/* ---------- room navigation: dock + room list + scroll spy ---------- */
var secs=$$('.room'),dock=$('#dock'),rl=$('#rl'),rlList=$('#rlList'),dkNo=$('#dkNo'),dkT=$('#dkT'),cur=0;
secs.forEach(function(sec,i){
  var li=document.createElement('li'),a=document.createElement('a');a.href='#'+sec.id;a.innerHTML='<b>'+sec.dataset.no+'</b><span></span>';$('span',a).textContent=sec.dataset.title;
  a.addEventListener('click',function(){closeRl()});li.appendChild(a);rlList.appendChild(li);
});
function setCur(i){
  cur=i;dkNo.textContent=secs[i].dataset.no;dkT.textContent=secs[i].dataset.title;
  $$('a',rlList).forEach(function(a,j){a.classList.toggle('on',j===i)});
}
var lastY=scrollY,hideT=0;
function spy(){
  var yy=scrollY;if(yy>lastY+8){dock.classList.add('dock--away')}else if(yy<lastY-8){dock.classList.remove('dock--away')}lastY=yy;
  var y=innerHeight*0.35,first=secs[0].getBoundingClientRect().top;
  dock.hidden=!(first<innerHeight*0.6)||lb.hidden===false;
  var ct=$('#contact').getBoundingClientRect().top;if(ct<innerHeight*0.92)dock.hidden=true;
  var best=0;secs.forEach(function(sec,i){if(sec.getBoundingClientRect().top<=y)best=i});
  if(best!==cur||!dkNo.textContent)setCur(best);
}
addEventListener('scroll',spy,{passive:true});addEventListener('resize',spy);setCur(0);spy();
function goRoom(i){i=Math.max(0,Math.min(secs.length-1,i));secs[i].scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}
$('#dkP').addEventListener('click',function(){var t=secs[cur].getBoundingClientRect().top;goRoom(t<-40?cur:cur-1)});
$('#dkN').addEventListener('click',function(){goRoom(cur+1)});
function openRl(){rl.hidden=false;document.body.style.overflow='hidden';$('#dkM').setAttribute('aria-expanded','true');$('#rlX').focus()}
function closeRl(){rl.hidden=true;document.body.style.overflow='';$('#dkM').setAttribute('aria-expanded','false')}
$('#dkM').addEventListener('click',openRl);$('#rlX').addEventListener('click',closeRl);
addEventListener('keydown',function(e){if(!rl.hidden&&e.key==='Escape')closeRl()});
})();
