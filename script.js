(function(){
  var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = !window.matchMedia || window.matchMedia('(pointer:fine)').matches;

  /* live Zulu clock */
  var el=document.getElementById('clock');
  if(el){
    function pad(n){return String(n).padStart(2,'0');}
    function tick(){var d=new Date();el.textContent=pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+':'+pad(d.getUTCSeconds())+' Z';}
    tick();setInterval(tick,1000);
  }

  /* mobile nav */
  var btn=document.getElementById('menuBtn'), scrim=document.getElementById('scrim');
  function closeNav(){document.body.classList.remove('nav-open');}
  if(btn){btn.addEventListener('click',function(){document.body.classList.toggle('nav-open');});}
  if(scrim){scrim.addEventListener('click',closeNav);}
  document.querySelectorAll('#railnav a').forEach(function(a){a.addEventListener('click',closeNav);});

  /* inject live SIGNAL equalizer into the status bar */
  var sbRight=document.querySelector('.statusbar .sb-right');
  if(sbRight){
    var sig=document.createElement('span');
    sig.className='sb-hide';
    sig.innerHTML='<b>SIGNAL</b> <span class="sig"><i></i><i></i><i></i><i></i></span>';
    sbRight.insertBefore(sig, sbRight.firstChild);
  }

  /* hero boot sequence: type a short init log, settle on final line */
  var line=document.querySelector('.hero-line');
  if(line){
    var cur=line.querySelector('.cursor') || document.createElement('span');
    cur.className='cursor';
    var steps=['> establishing uplink','> operator file loaded','> focus locked'];
    if(rm){
      line.textContent=''; line.appendChild(document.createTextNode('> focus locked')); line.appendChild(cur);
    } else {
      var txt=document.createElement('span'); line.textContent=''; line.appendChild(txt); line.appendChild(cur);
      var si=0, ci=0;
      function type(){
        var s=steps[si];
        if(ci<=s.length){ txt.textContent=s.slice(0,ci); ci++; setTimeout(type,26); }
        else if(si<steps.length-1){ si++; ci=0; setTimeout(type,620); }
      }
      setTimeout(type,320);
    }
  }

  /* hero targeting reticle (desktop, motion allowed) */
  var hero=document.querySelector('.hero');
  if(hero && fine && !rm){
    var r=document.createElement('div'); r.id='reticle';
    r.innerHTML='<div class="rx"></div><div class="ry"></div><div class="rbox"></div><div class="rc"></div>';
    hero.appendChild(r);
    var rx=r.querySelector('.rx'), ry=r.querySelector('.ry'), rb=r.querySelector('.rbox'), rc=r.querySelector('.rc');
    var raf=null, px=0, py=0, vis=false;
    function draw(){
      raf=null;
      rx.style.top=py+'px'; ry.style.left=px+'px';
      rb.style.left=px+'px'; rb.style.top=py+'px';
      rc.style.left=px+'px'; rc.style.top=py+'px';
      rc.textContent='TRK '+String(Math.round(px)).padStart(4,'0')+' : '+String(Math.round(py)).padStart(4,'0');
    }
    hero.addEventListener('mousemove',function(e){
      var b=hero.getBoundingClientRect(); px=e.clientX-b.left; py=e.clientY-b.top;
      if(!vis){vis=true; r.style.opacity='1';}
      if(!raf) raf=requestAnimationFrame(draw);
    });
    hero.addEventListener('mouseleave',function(){vis=false; r.style.opacity='0';});
  }

  /* active-section highlight is per-page (multi-page site); handled by 'active' class in markup */
})();

/* policy memo archive: topic filters, search, open-all, deep links */
(function(){
  var list=document.getElementById('memoList');
  if(!list) return;
  var cards=[].slice.call(list.querySelectorAll('.memo'));
  var btns=[].slice.call(document.querySelectorAll('.mfilter'));
  var search=document.getElementById('memoSearch');
  var status=document.getElementById('memoStatus');
  var empty=document.getElementById('memoEmpty');
  var expand=document.getElementById('memoExpand');
  var reset=document.getElementById('memoReset');
  var topic='all', q='';

  cards.forEach(function(c){
    c._text=c.textContent.toLowerCase().replace(/\s+/g,' ');
    c._topics=(c.getAttribute('data-topics')||'').split(/\s+/);
  });
  function count(t){return t==='all'?cards.length:cards.filter(function(c){return c._topics.indexOf(t)>-1;}).length;}
  function label(t){var b=btns.filter(function(x){return x.getAttribute('data-topic')===t;})[0];return b?b.firstChild.textContent.trim():t;}
  btns.forEach(function(b){var n=b.querySelector('.n'); if(n) n.textContent=count(b.getAttribute('data-topic'));});

  function apply(){
    var shown=0;
    cards.forEach(function(c){
      var ok=(topic==='all'||c._topics.indexOf(topic)>-1)&&(!q||c._text.indexOf(q)>-1);
      c.hidden=!ok; if(ok) shown++;
    });
    var msg='Showing '+shown+' of '+cards.length+' memos';
    if(topic!=='all') msg+=' · '+label(topic);
    if(q) msg+=' · matching \u201c'+q+'\u201d';
    status.textContent=msg;
    empty.hidden=shown>0;
  }
  function setTopic(t, fromUser){
    topic=t;
    btns.forEach(function(b){b.setAttribute('aria-pressed', b.getAttribute('data-topic')===t?'true':'false');});
    if(fromUser) try{
      var u=new URL(window.location.href);
      if(t==='all') u.searchParams.delete('topic'); else u.searchParams.set('topic',t);
      u.hash=''; history.replaceState(null,'',u.toString());
    }catch(e){}
    apply();
  }
  btns.forEach(function(b){b.addEventListener('click',function(){setTopic(b.getAttribute('data-topic'), true);});});
  if(search){search.addEventListener('input',function(){q=search.value.trim().toLowerCase(); apply();});}
  if(reset){reset.addEventListener('click',function(){if(search) search.value=''; q=''; setTopic('all', true);});}
  if(expand){
    expand.addEventListener('click',function(){
      var open=expand.getAttribute('aria-pressed')!=='true';
      list.querySelectorAll('details.hl-toggle').forEach(function(d){d.open=open;});
      expand.setAttribute('aria-pressed',open?'true':'false');
      expand.textContent=open?'Close all highlights':'Open all highlights';
    });
  }

  var start='all';
  try{var p=new URL(window.location.href).searchParams.get('topic'); if(p&&count(p)) start=p;}catch(e){}
  setTopic(start);

  function openFromHash(){
    var id=decodeURIComponent((window.location.hash||'').slice(1));
    var card=id&&document.getElementById(id);
    if(!card||!card.classList.contains('memo')) return;
    if(card.hidden){ if(search) search.value=''; q=''; topic='all'; btns.forEach(function(b){b.setAttribute('aria-pressed', b.getAttribute('data-topic')==='all'?'true':'false');}); apply(); }
    var d=card.querySelector('details.hl-toggle'); if(d) d.open=true;
    card.classList.add('is-flash');
    setTimeout(function(){card.classList.remove('is-flash');},1600);
    var sb=document.querySelector('.statusbar'), tb=document.querySelector('.topbar');
    var off=Math.max(sb&&getComputedStyle(sb).position==='sticky'?sb.offsetHeight:0, tb&&getComputedStyle(tb).display!=='none'?tb.offsetHeight:0)+16;
    window.scrollTo(0, card.getBoundingClientRect().top+window.pageYOffset-off);
  }
  window.addEventListener('hashchange',openFromHash);
  if(window.location.hash) setTimeout(openFromHash,60);
})();

/* v5.1 · fluid buttons, liquid nav, glass sheen, expanding details, expand-into-section transitions */
(function(){
  var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=!window.matchMedia||window.matchMedia('(pointer:fine)').matches;
  var root=document.documentElement, body=document.body;
  var liquid=body.classList.contains('liquid');

  /* ---- buttons: the fill follows the pointer, with a small magnetic pull ---- */
  var BTN='.btn,.mfilter,.mtool,.lp-chip,.lp-enter-sm,.tag';
  if(fine&&!rm){
    var pend=null, lastE=null;
    document.addEventListener('pointermove',function(e){
      lastE=e;
      if(pend) return;
      pend=requestAnimationFrame(function(){
        pend=null; var ev=lastE, t=ev.target; if(!t||!t.closest) return;
        var b=t.closest(BTN);
        if(b){
          var r=b.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
          b.style.setProperty('--bx',x+'px'); b.style.setProperty('--by',y+'px');
          b.style.setProperty('--tx',((x/r.width)-.5)*6+'px'); b.style.setProperty('--ty',((y/r.height)-.5)*4+'px');
        }
        if(liquid){
          var p=t.closest('.panel,.hero');
          if(p){var pr=p.getBoundingClientRect(); p.style.setProperty('--mx',(ev.clientX-pr.left)+'px'); p.style.setProperty('--my',(ev.clientY-pr.top)+'px');}
        }
      });
    },{passive:true});
    document.addEventListener('pointerout',function(e){
      var b=e.target.closest&&e.target.closest(BTN);
      if(b&&!(e.relatedTarget&&b.contains(e.relatedTarget))){b.style.setProperty('--tx','0px');b.style.setProperty('--ty','0px');}
    },{passive:true});
  }

  /* ---- liquid nav: the highlight's leading edge springs ahead and the trailing edge catches up, so it stretches like a drop ---- */
  var nav=document.getElementById('railnav');
  if(nav&&liquid){
    var goo=document.createElement('div'); goo.className='nav-goo'; goo.setAttribute('aria-hidden','true'); goo.innerHTML='<i></i>';
    nav.insertBefore(goo,nav.firstChild);
    var links=[].slice.call(nav.querySelectorAll('a')), home=nav.querySelector('a.active')||links[0], at=null;
    var moveTo=function(a){
      var top=a.offsetTop, bot=goo.clientHeight-(a.offsetTop+a.offsetHeight);
      if(at&&at!==a){ goo.classList.toggle('down',a.offsetTop>at.offsetTop); goo.classList.toggle('up',a.offsetTop<at.offsetTop); }
      goo.style.setProperty('--t',top+'px'); goo.style.setProperty('--b',bot+'px');
      links.forEach(function(l){l.classList.toggle('is-lit',l===a);});
      at=a;
    };
    moveTo(home);
    links.forEach(function(a){
      a.addEventListener('pointerenter',function(){moveTo(a);});
      a.addEventListener('focus',function(){moveTo(a);});
    });
    nav.addEventListener('pointerleave',function(){moveTo(home);});
    window.addEventListener('resize',function(){var h=at; at=null; moveTo(h||home);});
  }

  /* ---- details: open and close with a smooth height change ---- */
  if(!rm&&Element.prototype.animate){
    document.addEventListener('click',function(e){
      var s=e.target.closest&&e.target.closest('details.more>summary'); if(!s) return;
      var d=s.parentNode; e.preventDefault();
      if(d._a){d._a.cancel();d._a=null;}
      var from=d.offsetHeight, inner=d.querySelector('.more-inner'), opening=!d.open;
      if(opening) d.open=true;
      var to=opening?d.offsetHeight:s.offsetHeight;
      var dur=Math.min(720,300+Math.abs(to-from)*0.12);
      d.style.overflow='hidden';
      d._a=d.animate({height:[from+'px',to+'px']},{duration:dur,easing:'cubic-bezier(.22,1,.36,1)'});
      if(opening&&inner) inner.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:Math.min(600,dur),easing:'cubic-bezier(.22,1,.36,1)'});
      d._a.onfinish=function(){ if(!opening) d.open=false; d.style.overflow=''; d._a=null; };
    });
  }

  /* ---- expand into the section: the clicked element grows into a full-screen portal ---- */
  var TITLES={'index.html':['Landing','Cameron K. Nichols'],'overview.html':['Section 00','Overview'],'about.html':['Section 01','About Me'],
    'security.html':['Section 02','Security & Geopolitics'],'technology.html':['Section 03','Tech & Infrastructure'],'memos.html':['Section 04','Policy Memos'],
    'writing.html':['Section 05','Writing'],'resume.html':['Section 06','Résumé'],'contact.html':['Section 07','Contact']};
  function pageOf(u){return (u.pathname.split('/').pop()||'index.html');}
  function clearIn(){root.classList.remove('lq-in','lq-go');root.removeAttribute('data-lq');root.removeAttribute('data-lq-k');}
  if(root.classList.contains('lq-in')){
    requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.add('lq-go'); setTimeout(clearIn,950);});});
  }
  window.addEventListener('pageshow',function(e){
    if(!e.persisted) return;
    [].forEach.call(document.querySelectorAll('.lq-portal'),function(p){p.remove();});
    clearIn();
  });
  if(!rm&&Element.prototype.animate){
    document.addEventListener('click',function(e){
      if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
      var a=e.target.closest&&e.target.closest('a[href]');
      if(!a||a.target==='_blank'||a.hasAttribute('download')) return;
      var u; try{u=new URL(a.getAttribute('href'),location.href);}catch(_){return;}
      if(u.protocol!==location.protocol||u.host!==location.host) return;
      var dest=pageOf(u), t=TITLES[dest];
      if(!t||(dest===pageOf(location)&&u.search===location.search)) return;
      e.preventDefault();
      try{sessionStorage.setItem('lq',JSON.stringify(t));}catch(_){}
      var r=a.getBoundingClientRect(), br=parseFloat(getComputedStyle(a).borderTopLeftRadius)||10;
      if(r.width<6||r.height<6) r={left:e.clientX-20,top:e.clientY-20,width:40,height:40};
      br=Math.min(br,r.height/2,r.width/2);
      var el=document.createElement('div'); el.className='lq-portal';
      el.innerHTML='<span class="k"></span><span class="t"></span>';
      el.firstChild.textContent=t[0]; el.lastChild.textContent=t[1];
      el.style.left=r.left+'px'; el.style.top=r.top+'px'; el.style.width=r.width+'px'; el.style.height=r.height+'px'; el.style.borderRadius=br+'px';
      body.appendChild(el);
      var gone=false, go=function(){ if(gone) return; gone=true; location.href=u.href; };
      var anim=el.animate([
        {left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:br+'px'},
        {borderRadius:'46% 54% 42% 58% / 54% 44% 56% 46%',offset:.5},
        {left:'0px',top:'0px',width:innerWidth+'px',height:innerHeight+'px',borderRadius:'0px'}
      ],{duration:700,easing:'cubic-bezier(.76,0,.24,1)',fill:'forwards'});
      [].forEach.call(el.children,function(s,i){
        s.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,delay:330+i*50,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
      });
      anim.onfinish=function(){setTimeout(go,80);};
      setTimeout(go,1400);
    });
  }
})();

/* v5.2 · center island nav + light mode */
(function(){
  var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hover=!window.matchMedia||window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var root=document.documentElement;

  /* ---- island: hover or click to expand into the sections ---- */
  var island=document.getElementById('island'), bar=document.getElementById('islBar');
  if(island&&bar){
    var timer=null, pinned=false;
    var curEl=bar.querySelector('.isl-cur'), orbEl=bar.querySelector('.isl-orb'), ctaEl=bar.querySelector('.isl-cta');
    var fit=function(){
      if(!curEl||!orbEl||!ctaEl) return;
      var cs=getComputedStyle(bar), gap=parseFloat(cs.columnGap)||12;
      var secEl=curEl.querySelector('.isl-sec'), kEl=curEl.querySelector('.isl-k');
      var curW=Math.max(secEl?secEl.scrollWidth:0,kEl?kEl.scrollWidth:0,curEl.scrollWidth);
      var need=orbEl.offsetWidth+curW+ctaEl.offsetWidth+gap*2+parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight)+6;
      island.style.setProperty('--w',Math.max(300,Math.ceil(need))+'px');
    };
    fit();
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize',fit);
    var set=function(v){
      island.classList.toggle('open',v); bar.setAttribute('aria-expanded',v?'true':'false');
      if(!v) pinned=false;
    };
    if(hover){
      island.addEventListener('pointerenter',function(){clearTimeout(timer); timer=setTimeout(function(){set(true);},70);});
      island.addEventListener('pointerleave',function(){clearTimeout(timer); if(!pinned) timer=setTimeout(function(){set(false);},320);});
    }
    bar.addEventListener('click',function(){
      clearTimeout(timer);
      if(!island.classList.contains('open')){set(true);pinned=true;}
      else if(!pinned&&hover){pinned=true;}
      else set(false);
    });
    island.addEventListener('focusin',function(){clearTimeout(timer); set(true);});
    island.addEventListener('focusout',function(e){ if(!island.contains(e.relatedTarget)&&!pinned){ timer=setTimeout(function(){set(false);},120);} });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&island.classList.contains('open')){ set(false); bar.focus({preventScroll:true}); } });
    document.addEventListener('pointerdown',function(e){ if(island.classList.contains('open')&&!island.contains(e.target)) set(false); });
  }

  /* ---- light mode: saved per browser, switched with a circular reveal from the toggle ---- */
  var toggles=[].slice.call(document.querySelectorAll('.theme-toggle'));
  var cur=function(){return root.getAttribute('data-theme')==='light'?'light':'dark';};
  var sync=function(){var on=cur()==='light'; toggles.forEach(function(b){b.setAttribute('aria-pressed',on?'true':'false');});};
  var apply=function(t){
    if(t==='light') root.setAttribute('data-theme','light'); else root.removeAttribute('data-theme');
    try{localStorage.setItem('ckn-theme',t);}catch(_){}
    sync();
    try{document.dispatchEvent(new CustomEvent('themechange',{detail:t}));}catch(_){}
  };
  sync();
  toggles.forEach(function(b){
    b.addEventListener('click',function(e){
      e.stopPropagation();
      var next=cur()==='light'?'dark':'light';
      var r=b.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
      var far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
      if(!rm&&document.startViewTransition){
        var vt=document.startViewTransition(function(){apply(next);});
        vt.ready.then(function(){
          root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+far+'px at '+x+'px '+y+'px)']},
            {duration:720,easing:'cubic-bezier(.76,0,.24,1)',pseudoElement:'::view-transition-new(root)'});
        }).catch(function(){});
      } else apply(next);
    });
  });
})();

/* v5.5 · hex grid background: a dark honeycomb whose cells light up white under the cursor,
   leave a short fading trail, and ripple outward when you click an empty spot */
/* This flat version is the fallback. hex3d.js draws the 3D grid when WebGL is available. */
window.startHex2D=function(){
  if(window.__hex2d||window.__hex3d) return; window.__hex2d=true;
  var cv=document.querySelector('.bg-fx'); if(!cv||!cv.getContext) return;
  var ctx=cv.getContext('2d'); if(!ctx) return;
  var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root=document.documentElement;
  var base=document.createElement('canvas'), bctx=base.getContext('2d');
  var W=0,H=0,dpr=1,R=30,cx=[],cy=[],E=null,N=0,HX=[],HY=[];
  var mx=-1e4,my=-1e4,tx=-1e4,ty=-1e4,waves=[],lastMove=0;
  var light=function(){return root.getAttribute('data-theme')==='light';};

  function hexPath(c,x,y,r){ c.moveTo(x+HX[0]*r,y+HY[0]*r); for(var k=1;k<6;k++) c.lineTo(x+HX[k]*r,y+HY[k]*r); c.closePath(); }
  for(var k=0;k<6;k++){var a=Math.PI/180*(60*k-30); HX.push(Math.cos(a)); HY.push(Math.sin(a));}

  function build(){
    W=innerWidth; H=innerHeight; dpr=Math.min(window.devicePixelRatio||1,2);
    R=W<700?15:19;
    cv.width=base.width=Math.round(W*dpr); cv.height=base.height=Math.round(H*dpr);
    var w=Math.sqrt(3)*R, vs=1.5*R; cx=[];cy=[];
    for(var row=-1,y=0; y<H+R*2; row++){ y=row*vs; var off=(row&1)?w/2:0; for(var x=-w; x<W+w; x+=w){ cx.push(x+off); cy.push(y); } }
    N=cx.length; E=new Float32Array(N);
    paintBase();
  }
  function paintBase(){
    var L=light(); bctx.setTransform(dpr,0,0,dpr,0,0); bctx.clearRect(0,0,W,H);
    var g=bctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,L?'rgba(236,239,242,0.9)':'rgba(10,11,13,1)'); g.addColorStop(1,L?'rgba(222,227,232,0.9)':'rgba(4,4,5,1)');
    bctx.fillStyle=g; bctx.fillRect(0,0,W,H);
    bctx.lineWidth=1; bctx.strokeStyle=L?'rgba(14,24,36,0.07)':'rgba(167,182,194,0.05)';
    bctx.beginPath(); for(var i=0;i<N;i++) hexPath(bctx,cx[i],cy[i],R*0.96); bctx.stroke();
    // faint inner bevel so the honeycomb reads as cells, not lines
    bctx.strokeStyle=L?'rgba(255,255,255,0.6)':'rgba(255,255,255,0.018)';
    bctx.beginPath(); for(var j=0;j<N;j++) hexPath(bctx,cx[j],cy[j]-0.8,R*0.88); bctx.stroke();
  }

  var FOCUS='.panel,a,button,input,summary,details,.island,.tag,.mtag,.memo-toolbar,.memo-filters,.memo-status,p,h1,h2,h3,h4,li,.eyebrow,.hero-kicker,.hero-line,.lead,.cv-head,img,figure,table,.doc-lead,.doc-stat,.doc-byline,footer';
  window.addEventListener('pointermove',function(e){ if(e.target.closest&&e.target.closest(FOCUS)){tx=ty=-1e4;} else {tx=e.clientX;ty=e.clientY;} lastMove=performance.now();wake();},{passive:true});
  document.addEventListener('pointerleave',function(){tx=ty=-1e4;});
  window.addEventListener('pointerdown',function(e){
    tx=e.clientX;ty=e.clientY;lastMove=performance.now();
    if(!rm&&!(e.target.closest&&e.target.closest('a,button,input,summary,.island'))){ waves.push({x:e.clientX,y:e.clientY,t0:performance.now()}); if(waves.length>4) waves.shift(); }
    wake();
  },{passive:true});

  var lastT=0, nextTw=0, awake=false;
  function step(t){
    var dt=lastT?Math.min(64,t-lastT):16; lastT=t;
    var L=light(), decay=rm?0:Math.pow(0.03,dt/1000), maxE=0;
    if(tx>-9e3){ if(mx<-9e3||rm){mx=tx;my=ty;} else {mx+=(tx-mx)*Math.min(1,dt/35); my+=(ty-my)*Math.min(1,dt/35);} } else { mx=my=-1e4; }
    waves=waves.filter(function(w){return t-w.t0<1500;});
    var reach=R*2.7;
    for(var i=0;i<N;i++){
      var e=E[i]*decay, x=cx[i], y=cy[i];
      if(mx>-9e3){ var dx=x-mx,dy=y-my,d=Math.sqrt(dx*dx+dy*dy); if(d<reach){ var h=1-d/reach; h=h*h*(3-2*h); if(h>e) e=h; } }
      for(var q=0;q<waves.length;q++){ var wv=waves[q], age=(t-wv.t0)/1000, Rr=age*720, wx=x-wv.x, wy=y-wv.y, dd=Math.abs(Math.sqrt(wx*wx+wy*wy)-Rr); if(dd<R){ var v=(1-dd/R)*0.85*(1-age/1.5); if(v>e) e=v; } }
      E[i]=e; if(e>maxE) maxE=e;
    }
    if(!rm&&t>nextTw){ nextTw=t+260+Math.random()*420; var r=(Math.random()*N)|0; if(E[r]<0.3) E[r]=0.2+Math.random()*0.16; }
    // draw
    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); ctx.drawImage(base,0,0);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(mx>-9e3){
      var gl=ctx.createRadialGradient(mx,my,0,mx,my,R*5.5);
      gl.addColorStop(0,L?'rgba(255,255,255,0.35)':'rgba(255,255,255,0.05)'); gl.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=gl; ctx.fillRect(mx-R*6,my-R*6,R*12,R*12);
    }
    var edge=L?'56,88,122':'255,255,255';
    for(var b=0;b<N;b++){
      var en=E[b]; if(en<0.02) continue;
      ctx.fillStyle='rgba(255,255,255,'+(L?en*0.6:en*en*0.2).toFixed(3)+')';
      ctx.strokeStyle='rgba('+edge+','+(L?en*0.4:en*0.45).toFixed(3)+')';
      ctx.lineWidth=1+en;
      ctx.beginPath(); hexPath(ctx,cx[b],cy[b],R*0.93); ctx.fill(); ctx.stroke();
      if(en>0.45){ ctx.strokeStyle='rgba('+edge+','+Math.min(1,(en-0.45)*(L?1:1.3)).toFixed(3)+')'; ctx.lineWidth=1; ctx.beginPath(); hexPath(ctx,cx[b],cy[b],R*0.6); ctx.stroke(); }
    }
    return maxE>0.42||waves.length>0||(t-lastMove<500);
  }
  function loop(t){ if(document.hidden){awake=false;return;} var more=step(t); if(more) requestAnimationFrame(loop); else if(!rm) setTimeout(function(){requestAnimationFrame(loop);},66); else awake=false; }
  function wake(){ if(!awake){ awake=true; lastT=0; requestAnimationFrame(loop); } }

  build();
  window.addEventListener('resize',function(){ build(); wake(); });
  document.addEventListener('themechange',function(){ paintBase(); wake(); });
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) wake(); });
  if(rm){ step(performance.now()); } else wake();
};
(function(){
  if(!document.querySelector('.bg-fx')) return;
  if(!('noModule' in HTMLScriptElement.prototype)){ window.startHex2D(); return; }
  setTimeout(function(){ if(!window.__hex3d) window.startHex2D(); },2500);
})();
