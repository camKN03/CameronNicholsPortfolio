/* Landing page globe: a dotted Earth marking places tied to Cam's work,
   linked back to Washington, D.C. Drag to rotate; it tours the nodes when idle. */
(function(){
  var canvas=document.getElementById('globe');
  if(!canvas||!canvas.getContext) return;
  var ctx=canvas.getContext('2d');
  var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D2R=Math.PI/180;

  var NODES=[
    {name:'Washington, D.C.',kind:'Home base',lat:38.95,lon:-77.03,href:'memos.html',cta:'Open policy memos',
     desc:'Policy memos on AI, cyber, energy, and fintech written at MindsetDC. Cyber policy at Cornerstone Government Affairs from spring 2027.'},
    {name:'Doha, Qatar',kind:'Field work',lat:25.29,lon:51.53,href:'security.html',cta:'Open casefile',
     desc:'OSINT and conflict research at the Middle East Council on Global Affairs during the June 2025 regional escalation.'},
    {name:'Tehran, Iran',kind:'Issue brief',lat:35.69,lon:51.39,href:'security.html',cta:'Read the brief',
     desc:'The Iran and Israel conflict, the strike on Al-Udeid, and what it meant for Qatar and Gulf alignment.'},
    {name:'Riyadh, Saudi Arabia',kind:'Senior thesis',lat:24.71,lon:46.68,href:'security.html',cta:'Read the thesis',
     desc:'Rentier political economy and the push to diversify in Saudi Arabia and Qatar.'},
    {name:'Beijing, China',kind:'Supply chains',lat:39.90,lon:116.40,href:'memos.html#minerals',cta:'Open the memo',
     desc:'Critical mineral chokepoints and the US and China race in AI and military technology.'},
    {name:'Accra, Ghana',kind:'Energy infrastructure',lat:5.60,lon:-0.19,href:'technology.html',cta:'Open casefile',
     desc:'A solar market review and West African grid development work with Tangelic.'},
    {name:'Bamako, Mali',kind:'Concept note',lat:12.64,lon:-8.00,href:'security.html',cta:'Read the note',
     desc:'How women’s education shapes stability in fragile states across the Sahel, Africa, and MENA.'},
    {name:'Bangui, Central African Rep.',kind:'Concept note',lat:4.39,lon:18.56,href:'resume.html',cta:'See the résumé',
     desc:'Russian mercenary and Wagner successor networks and their effects across Africa.'},
    {name:'Brussels, Belgium',kind:'Policy research',lat:50.85,lon:4.35,href:'resume.html',cta:'See the résumé',
     desc:'Africa and Europe bilateral relations and their downstream effects on African energy security.'},
    {name:'Abilene, Texas',kind:'Data project',lat:32.45,lon:-99.73,href:'technology.html',cta:'Open the tracker',
     desc:'A live map of gigawatt-scale AI data center campuses and the grid pressure behind them.'}
  ];

  /* ---------- geometry ---------- */
  function vec(lat,lon){lat*=D2R;lon*=D2R;var c=Math.cos(lat);return [c*Math.sin(lon),Math.sin(lat),c*Math.cos(lon)];}
  var MASK="AAAAAAAAABAAQkJIAAhLIQMkJIWEhIAEEBJCAkDAAZk6IQNgYAAMhJAjMjJADsTYgRk5MkNi7sjMGplpMfEtZv3Mpr3WNvf6Sttf+ztff+Xt//2Vt7/+9t732tv5/ztvf+ft/P+dt/v2Vv7+ylv5eztv9++tvN21s/L3Vsbu31t5Oysn5e+snJ2Xk3J3VmbOzUm5OSMr5+ak7JyR03JzRn7OzUmZOSMv5+aE7Jy70zNzQn7OzInZOTG3Z+bE/Jyb03NzRm7Pzen5OTU35+bk3J6b03NzSm7Ozcm5OTW35+bU3Jybk3Nzak7Ozek5OTWn5+b0nJyb03Nzam7Pyak5OTW35+bUnJybU3Nyam7Ozam5OTWn4+bUnJybUXNyakbGzak5OTGj5ubUnIybUXNyakbNzeg5OTOj5uTEjIqRkXN6akbFyYgZNSOj5+TEjIqREXNqTk7FyYkZNScmZtSEnIqTE3NqRkzMyYk5FSMmZtSEmIiRE3NqRkzOiQk5FSMmZtSUmJyTE3NqRk7MqAk5ESOmZtSEjJ6RUzJiRkzNiAkZPSOmZuSEmJoREzJqRkzN6AkZNSOmZNSEmJoREzJqRkzJ6Ak5NSOmZNSEmJLRUzJqTkzJqAk5JaemZNSEmJJRU3JqTkzJqSkxJaem5NSUmJJTUnJqSk3JKSkxJaem5JSUmJJTUGJKSknJKSkxJaek9NSUkpJTUGJKSknJKSklJaekxFSckpJTUGpKSknJKCglJaekxBSUkpJTUEoKSkmJKCklBaek1BSckgJTUEoKSkmpKCklBaeklBSckgJTUkoKSkmpKCklBaamlBSUkkJTUkoKSEmpoSElBaaklBSQmkJBUkoKTEmhKSA1BYaElFSQkkJBQEoqDAkpISA1hYaklBSQkkJBQGoqDAmpKSAlhYaA1BQQklJBQGoKCgGpKSAkhYaA1BQQglJBQEoKCwGpISAEhYKA1BQUglJCQGgKCQGpKSAUhYCA0BQWglpCQCgKCQGpKSAEpYCAUBQWAlJCQCgKSQEhICAEpYCAUBQSAlJQQAgKCQEhICQEpICAUBQSAkJAQQgKCQUhISQEpISCUBQSAkJCQQhoCQUhoCwEhISCUFASCkJCQShICQUhqCwEpISCUFASCkJAUQgICQUhoCwUpISCEFASCkJAUQgICQUhoCQUhICCEFASCkJAUSgoSQUBoCQUlYCCEFASigJAQSgoQAUBoCQVFYCCAFAQCgJAQSgqQAUBoCAVFICCUFQACgJAQSgqAAUBqAAVBICCQFQACgJAQagqAAWBqAAVBICiUFQACgJRASgoAAWBqAAVBKACUFQACgJRASoqAEWgqAAVBKICUFAACgJRESooAAWgqAAVFKICUFAACoBRASooBAWgoAgVFKIiVFCECkhRESooBgWkoAgUEIICUFQMCkhBESooBgXkqAgUEIICUFQMCkhBESogBkWkoAgUEIICUFAMCkhBESogBkWkoAgUEIICUECMCkhBESogBAWgoAgVkIIiUECICkhBESggRAWgoBAUkIICUEAMCkBBASggBAWggBAUkKICUEAICkBBASggBAWggBAUgIICUEAICkBBASggBQWggBAUgIIiUEAICkABASgCBQWggBAUgYICUAQKCkABISgKBUWgiBAUgIICUAQKCkARISgABUWgiBQUgCICUBQKCkARISgCBUWgKBQUgCIDUAQKikBRCSgCRUSgKBQUgCICcASKiEBRCCgCRQSgKBQQgaICUASKiEBRKCgCRQSgCBQRgaIQUASKiEBRKCICRUSgCBQRgaIQVASKiEARKCICRQGoCBQRgaJQRASKiFARKCICRQGoCBQRoSJQRASKglARKCICRaGoCBQBoSJQRASKglARKAICReCICBQBoSJQBASKgBARKAJCRaAICBQBoSJQBASKgBERKAJCRaAICBQBISJQBASKQBERKAJCRaAICBQBIyJQBASKQBEQKAJCRKAICBQBIyBQBISKQBEQKAJGQKAICBQBIiBQBISIQBEQKAJGQKAICBABIiBQAISAQAEQIABEQKAACBGBIiAQAIiAQAEQIAAEQIAACAGAAiAAAAiAAAEQAAAEQIAAEAAAAiAAAAiAAAEQAAAEQIAAEAAAAiAAAAiEAAEgAAAEQgAAEAAAAgAAAAgEAAAgAAAEAAAAEAAAAEAAAAgAAAAgAAAEAAAAEAgAAEAAAACAAAAgEAAAgAAAEAAAAEAgAACAAAAgAAAAgEAAAAAAAEAAAAAAgQAgAAAAgAAAAAAAAEAAAAAAgQAAAAAAgAAAAAAAAEAAAAAAAQAAAAAAgAAAAAACAAAAAAAAAQAAAAAAgAAAAAACAAAAAAAAAQAAAAQAAAAAAAACAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", N=16000, GA=Math.PI*(3-Math.sqrt(5));
  var bytes=atob(MASK), pts=[];
  for(var i=0;i<N;i++){
    if(!(bytes.charCodeAt(i>>3)&(1<<(i&7)))) continue;
    var y=1-(i+0.5)*2/N, r=Math.sqrt(1-y*y), t=i*GA;
    var lat=Math.asin(y)/D2R, lon=Math.atan2(Math.sin(t)*r,Math.cos(t)*r)/D2R;
    pts.push(vec(lat,lon));
  }
  var P=new Float32Array(pts.length*3);
  pts.forEach(function(p,k){P[k*3]=p[0];P[k*3+1]=p[1];P[k*3+2]=p[2];});
  var NP=pts.length;

  NODES.forEach(function(n){n.v=vec(n.lat,n.lon);});
  function slerp(a,b,t,ang){var s=Math.sin(ang),k1=Math.sin((1-t)*ang)/s,k2=Math.sin(t*ang)/s;return [a[0]*k1+b[0]*k2,a[1]*k1+b[1]*k2,a[2]*k1+b[2]*k2];}
  var LINKS=NODES.slice(1).map(function(n,j){
    var a=NODES[0].v,b=n.v,ang=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])));
    var h=0.06+0.28*(ang/Math.PI), S=56, s=[];
    for(var q=0;q<=S;q++){var tt=q/S,p=slerp(a,b,tt,ang),lift=1+h*Math.sin(Math.PI*tt);s.push([p[0]*lift,p[1]*lift,p[2]*lift]);}
    return {to:j+1,s:s,off:j/9};
  });
  var GRAT=[];
  for(var la=-60;la<=60;la+=30){var line=[];for(var lo=-180;lo<=180;lo+=5)line.push(vec(la,lo));GRAT.push(line);}
  for(var lo2=-180;lo2<180;lo2+=30){var m=[];for(var la2=-80;la2<=80;la2+=5)m.push(vec(la2,lo2));GRAT.push(m);}

  /* ---------- view state ---------- */
  var lon0=-40, lat0=22, cl=1, sl=0, cp=1, sp=0;
  function setRot(){cl=Math.cos(lon0*D2R);sl=Math.sin(lon0*D2R);cp=Math.cos(lat0*D2R);sp=Math.sin(lat0*D2R);}
  var out=[0,0,0];
  function rot(x,y,z){var x1=x*cl-z*sl, z1=x*sl+z*cl; out[0]=x1; out[1]=y*cp-z1*sp; out[2]=y*sp+z1*cp; return out;}

  var W=0,H=0,R=0,cx=0,cy=0,dpr=1;
  function resize(){
    var b=canvas.getBoundingClientRect(); dpr=Math.min(window.devicePixelRatio||1,2);
    W=b.width; H=b.height; canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    var side=W>=360&&window.innerWidth>900;
    R=Math.min(W,H)*(side?0.37:0.43); cx=W*(side?0.44:0.5); cy=H*(side?0.43:0.5);
    need=true;
  }

  /* ---------- readout ---------- */
  var el=function(id){return document.getElementById(id);};
  var tCode=el('tCode'),tKind=el('tKind'),tName=el('tName'),tDesc=el('tDesc'),tCoord=el('tCoord'),tLink=el('tLink'),gLat=el('gLat'),gLon=el('gLon');
  var chips=el('chips');
  function fmt(v,pos,neg,pad){var a=Math.abs(v).toFixed(2);while(a.length<pad)a='0'+a;return a+(v>=0?pos:neg);}
  if(chips){
    chips.innerHTML=NODES.map(function(n,i){var short=n.name.split(',')[0];return '<button class="lp-chip" type="button" data-i="'+i+'" aria-pressed="false"><span>'+String(i+1).padStart(2,'0')+'</span> '+short+'</button>';}).join('');
    chips.addEventListener('click',function(e){var b=e.target.closest('.lp-chip'); if(b) focus(+b.getAttribute('data-i'),true);});
  }
  function readout(i){
    var n=NODES[i];
    tCode.textContent='Target '+String(i+1).padStart(2,'0')+' / '+NODES.length;
    tKind.textContent=n.kind; tName.textContent=n.name; tDesc.textContent=n.desc;
    tCoord.textContent=Math.abs(n.lat).toFixed(2)+'°'+(n.lat>=0?'N':'S')+' · '+Math.abs(n.lon).toFixed(2)+'°'+(n.lon>=0?'E':'W');
    tLink.setAttribute('href',n.href); tLink.firstChild.textContent=n.cta+' ';
    if(chips) [].forEach.call(chips.children,function(c,k){c.setAttribute('aria-pressed',k===i?'true':'false');});
  }

  /* ---------- focus + tour ---------- */
  var cur=0, anim=null, idleUntil=0, lastFocus=0, need=true;
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
  function focus(i,user){
    cur=i; readout(i);
    var n=NODES[i], tl=n.lon, tp=Math.max(-35,Math.min(45,n.lat*0.75));
    var dl=((tl-lon0+540)%360)-180;
    if(rm){lon0=tl;lat0=tp;setRot();anim=null;}
    else anim={l0:lon0,p0:lat0,dl:dl,dp:tp-lat0,t0:performance.now(),dur:1500};
    lastFocus=performance.now();
    if(user) idleUntil=performance.now()+10000;
    need=true;
  }

  /* ---------- input ---------- */
  var drag=null, hover=-1, proj=[];
  function nodeAt(x,y){
    var best=-1,bd=18*18;
    for(var i=0;i<proj.length;i++){var p=proj[i]; if(!p||!p.vis) continue; var dx=p.x-x,dy=p.y-y,d=dx*dx+dy*dy; if(d<bd){bd=d;best=i;}}
    return best;
  }
  function local(e){var b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];}
  canvas.addEventListener('pointerdown',function(e){
    var p=local(e); drag={x:p[0],y:p[1],sx:p[0],sy:p[1],moved:false,id:e.pointerId};
  });
  canvas.addEventListener('pointermove',function(e){
    var p=local(e);
    if(drag&&drag.id===e.pointerId){
      var dx=p[0]-drag.x, dy=p[1]-drag.y;
      if(!drag.moved&&Math.abs(p[0]-drag.sx)+Math.abs(p[1]-drag.sy)>4){drag.moved=true; try{canvas.setPointerCapture(e.pointerId);}catch(_){ } canvas.classList.add('dragging');}
      if(drag.moved){
        var k=(180/Math.PI)/R;
        lon0-=dx*k; lat0=Math.max(-70,Math.min(70,lat0+dy*k)); setRot();
        anim=null; idleUntil=performance.now()+10000; need=true;
      }
      drag.x=p[0]; drag.y=p[1];
    } else {
      var h=nodeAt(p[0],p[1]); if(h!==hover){hover=h; canvas.style.cursor=h>-1?'pointer':''; need=true;}
    }
  });
  function end(e){
    if(!drag) return;
    if(!drag.moved){var h=nodeAt(drag.sx,drag.sy); if(h>-1) focus(h,true);}
    canvas.classList.remove('dragging'); drag=null;
  }
  canvas.addEventListener('pointerup',end);
  canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('pointerleave',function(){if(!drag&&hover>-1){hover=-1;need=true;}});

  /* ---------- draw ---------- */
  var C_DATA, C_HI, DISK0, DISK1, LBL;
  function palette(){
    var light=document.documentElement.getAttribute('data-theme')==='light';
    C_DATA=light?'56,88,122':'167,182,194'; C_HI=light?'14,18,24':'246,248,250';
    DISK0=light?'rgba(255,255,255,0.96)':'rgba(30,34,41,0.95)'; DISK1=light?'rgba(226,232,239,0.96)':'rgba(12,14,17,0.95)';
    LBL=light?'rgba(255,255,255,0.85)':'rgba(10,11,13,0.75)'; need=true;
  }
  palette();
  document.addEventListener('themechange',palette);
  function draw(now){
    var c=ctx; c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
    // halo + disk
    var g=c.createRadialGradient(cx,cy,R*0.92,cx,cy,R*1.22);
    g.addColorStop(0,'rgba('+C_DATA+',0.10)'); g.addColorStop(1,'rgba('+C_DATA+',0)');
    c.fillStyle=g; c.beginPath(); c.arc(cx,cy,R*1.22,0,7); c.fill();
    var g2=c.createRadialGradient(cx-R*0.35,cy-R*0.4,R*0.1,cx,cy,R);
    g2.addColorStop(0,DISK0); g2.addColorStop(1,DISK1);
    c.fillStyle=g2; c.beginPath(); c.arc(cx,cy,R,0,7); c.fill();
    c.strokeStyle='rgba('+C_DATA+',0.28)'; c.lineWidth=1; c.stroke();
    // graticule
    c.strokeStyle='rgba('+C_DATA+',0.07)'; c.beginPath();
    for(var gi=0;gi<GRAT.length;gi++){var L=GRAT[gi],pen=false;for(var q=0;q<L.length;q++){var o=rot(L[q][0],L[q][1],L[q][2]);if(o[2]>0){var X=cx+R*o[0],Y=cy-R*o[1];if(pen)c.lineTo(X,Y);else{c.moveTo(X,Y);pen=true;}}else pen=false;}}
    c.stroke();
    // land dots, bucketed by depth
    var ds=Math.max(1.1,R/165), B=[[],[],[],[]], back=[];
    for(var k=0;k<NP;k++){
      var o2=rot(P[k*3],P[k*3+1],P[k*3+2]);
      var X2=cx+R*o2[0], Y2=cy-R*o2[1];
      if(o2[2]>0){var bi=o2[2]>0.75?3:o2[2]>0.45?2:o2[2]>0.2?1:0; B[bi].push(X2,Y2);}
      else if(o2[2]<-0.25) back.push(X2,Y2);
    }
    c.fillStyle='rgba('+C_DATA+',0.05)';
    for(var b=0;b<back.length;b+=2) c.fillRect(back[b]-ds*0.4,back[b+1]-ds*0.4,ds*0.8,ds*0.8);
    var AL=[0.28,0.5,0.72,0.95];
    for(var bb=0;bb<4;bb++){c.fillStyle='rgba('+C_DATA+','+AL[bb]+')';var A=B[bb];for(var a=0;a<A.length;a+=2)c.fillRect(A[a]-ds/2,A[a+1]-ds/2,ds,ds);}
    // arcs
    for(var li=0;li<LINKS.length;li++){
      var Lk=LINKS[li], on=(Lk.to===cur||Lk.to===hover), S=Lk.s, prev=null;
      c.strokeStyle=on?'rgba('+C_HI+',0.9)':'rgba('+C_DATA+',0.38)'; c.lineWidth=on?1.4:1; c.beginPath();
      Lk.vis=[];
      for(var q2=0;q2<S.length;q2++){
        var o3=rot(S[q2][0],S[q2][1],S[q2][2]); var X3=cx+R*o3[0],Y3=cy-R*o3[1];
        var vis=o3[2]>0||(o3[0]*o3[0]+o3[1]*o3[1])>1; Lk.vis.push(vis?[X3,Y3]:null);
        if(vis){if(prev)c.lineTo(X3,Y3);else c.moveTo(X3,Y3);prev=1;}else prev=null;
      }
      c.stroke();
      if(!rm){
        var tt=((now/3400)+Lk.off)%1;
        for(var tr=0;tr<4;tr++){
          var t2=tt-tr*0.018; if(t2<0) continue;
          var pi=t2*(S.length-1), i0=Math.floor(pi), f=pi-i0, A0=Lk.vis[i0], A1=Lk.vis[Math.min(i0+1,S.length-1)];
          if(!A0||!A1) continue;
          c.fillStyle='rgba('+C_HI+','+(on?0.95:0.75)*(1-tr*0.24)+')';
          var rr=(tr===0?2:1.4); c.beginPath(); c.arc(A0[0]+(A1[0]-A0[0])*f,A0[1]+(A1[1]-A0[1])*f,rr,0,7); c.fill();
        }
      }
    }
    // nodes
    c.font='500 10px "IBM Plex Mono", ui-monospace, monospace'; c.textBaseline='middle';
    for(var ni=0;ni<NODES.length;ni++){
      var n=NODES[ni], o4=rot(n.v[0],n.v[1],n.v[2]), X4=cx+R*o4[0], Y4=cy-R*o4[1], v=o4[2]>0.02;
      proj[ni]={x:X4,y:Y4,vis:v};
      if(!v){c.fillStyle='rgba('+C_DATA+',0.18)';c.beginPath();c.arc(X4,Y4,1.6,0,7);c.fill();continue;}
      var isCur=ni===cur, isHov=ni===hover;
      if(isCur&&!rm){var ph=(now%2000)/2000; c.strokeStyle='rgba('+C_HI+','+(0.6*(1-ph))+')'; c.lineWidth=1; c.beginPath(); c.arc(X4,Y4,5+ph*16,0,7); c.stroke();}
      c.fillStyle='rgba('+C_HI+','+(isCur||isHov?1:0.85)+')'; c.beginPath(); c.arc(X4,Y4,isCur?3.4:2.6,0,7); c.fill();
      c.strokeStyle='rgba('+C_HI+','+(isCur?0.9:0.35)+')'; c.lineWidth=1; c.beginPath(); c.arc(X4,Y4,isCur?7:5.5,0,7); c.stroke();
      if(isCur||isHov){
        var s=11; c.strokeStyle='rgba('+C_HI+',0.9)'; c.beginPath();
        c.moveTo(X4-s,Y4-s+4);c.lineTo(X4-s,Y4-s);c.lineTo(X4-s+4,Y4-s);
        c.moveTo(X4+s-4,Y4-s);c.lineTo(X4+s,Y4-s);c.lineTo(X4+s,Y4-s+4);
        c.moveTo(X4-s,Y4+s-4);c.lineTo(X4-s,Y4+s);c.lineTo(X4-s+4,Y4+s);
        c.moveTo(X4+s-4,Y4+s);c.lineTo(X4+s,Y4+s);c.lineTo(X4+s,Y4+s-4);
        c.stroke();
        var label=n.name.split(',')[0].toUpperCase(), right=X4<cx+R*0.45, lx=right?X4+18:X4-18;
        c.textAlign=right?'left':'right'; c.fillStyle=LBL;
        var tw=c.measureText(label).width; c.fillRect(right?lx-4:lx-tw-4,Y4-9,tw+8,18);
        c.fillStyle='rgba('+C_HI+',0.95)'; c.fillText(label,lx,Y4);
      } else {
        c.textAlign='left'; c.fillStyle='rgba('+C_DATA+',0.7)'; c.fillText(String(ni+1).padStart(2,'0'),X4+8,Y4-7);
      }
    }
  }

  /* ---------- loop ---------- */
  var last=performance.now(), frame=0, running=true, onscreen=true;
  function tick(now){
    var dt=Math.min(64,now-last); last=now;
    if(anim){
      var t=Math.min(1,(now-anim.t0)/anim.dur), e=ease(t);
      lon0=anim.l0+anim.dl*e; lat0=anim.p0+anim.dp*e; setRot(); need=true;
      if(t>=1) anim=null;
    } else if(!rm&&!drag){
      lon0+=dt*0.0012; setRot(); need=true;
      if(now>idleUntil&&now-lastFocus>5600) focus((cur+1)%NODES.length,false);
    }
    if(need||!rm){ draw(now); need=false; }
    if((frame++%8)===0&&gLat){gLat.textContent=fmt(lat0,'N','S',5); var ln=((lon0+540)%360)-180; gLon.textContent=fmt(ln,'E','W',6);}
    if(running&&onscreen) requestAnimationFrame(tick); else looping=false;
  }
  var looping=false;
  function start(){ if(!looping&&running&&onscreen){looping=true;last=performance.now();requestAnimationFrame(tick);} }
  document.addEventListener('visibilitychange',function(){running=!document.hidden; start();});
  if('IntersectionObserver' in window){ new IntersectionObserver(function(es){onscreen=es[0].isIntersecting; start();}).observe(canvas); }
  if('ResizeObserver' in window){ new ResizeObserver(function(){resize(); start();}).observe(canvas); } else { window.addEventListener('resize',resize); }

  setRot(); resize(); focus(0,false);
  if(rm){ lon0=NODES[0].lon; lat0=Math.max(-35,Math.min(45,NODES[0].lat*0.75)); setRot(); }
  start();

  /* boot line */
  var boot=document.getElementById('lpBoot');
  if(boot){
    var cursor=document.createElement('span'); cursor.className='cursor';
    var steps=['> establishing uplink','> '+NODES.length+' casefile nodes indexed','> focus locked'];
    if(rm){ boot.textContent=steps[2]; boot.appendChild(cursor); }
    else{
      var txt=document.createElement('span'); boot.textContent=''; boot.appendChild(txt); boot.appendChild(cursor);
      var si=0, ci=0;
      (function type(){var s=steps[si]; if(ci<=s.length){txt.textContent=s.slice(0,ci++); setTimeout(type,26);} else if(si<steps.length-1){si++;ci=0;setTimeout(type,640);}})();
    }
  }
})();
