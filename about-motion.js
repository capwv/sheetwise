(function(){
  var fig=document.querySelector('.about-photo');
  if(!fig) return;
  var stage=fig.querySelector('.fig-stage');
  var stack=fig.querySelector('.fig-stack');
  var veil=fig.querySelector('.fig-veil');
  var glow=fig.querySelector('.fig-glow');
  var sweep=fig.querySelector('.fig-sweep');
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  var blocks=[].slice.call(document.querySelectorAll('.about-grid .reveal'));
  blocks.forEach(function(el,i){el.style.transitionDelay=(i*80)+'ms'});

  if(reduce||!stage||!stack||!veil||!glow) return;

  var raf=null, active=false, swept=false;
  var tX=0,tY=0,sX=0,sY=0;      // pointer tilt targets / smoothed
  var tP=0,sP=0;                // scroll progress target / smoothed
  var geo={top:0,h:1}, box={w:180,h:580};
  var fine=window.matchMedia&&matchMedia('(pointer: fine)').matches;
  // reveal hole state
  var hX=0,hY=0,htX=0,htY=0,down=false,hasPtr=false,lastMove=0;

  function measure(){
    var r=fig.getBoundingClientRect();
    geo.top=r.top+window.pageYOffset;
    geo.h=r.height||1;
    var b=stack.getBoundingClientRect();
    box.w=b.width||180; box.h=b.height||580;
  }
  function compute(){
    var y=window.pageYOffset, vh=window.innerHeight;
    var p=(y+vh-geo.top)/(vh+geo.h);
    tP=p<0?0:p>1?1:p;
  }
  function loop(){
    raf=null;
    var k=0.10, t=performance.now();
    sX+=(tX-sX)*k; sY+=(tY-sY)*k; sP+=(tP-sP)*k;
    var idleY=Math.sin(t/950)*3.5, idleR=Math.sin(t/1300)*0.45;
    var fx=sX*9, fy=(sP-0.5)*34+idleY+sY*7;
    var fr=sX*0.7+idleR;
    stack.style.transform='translate3d('+fx.toFixed(2)+'px,'+fy.toFixed(2)+'px,0) rotateX('+(-sY*0.9).toFixed(2)+'deg) rotateY('+(sX*0.9).toFixed(2)+'deg) rotate('+fr.toFixed(2)+'deg)';
    var gx=-sX*15, gy=(sP-0.5)*16+Math.sin(t/1150+1.2)*6-sY*10;
    glow.style.transform='translate3d('+gx.toFixed(2)+'px,'+gy.toFixed(2)+'px,0)';
    // reveal hole target
    if(down||hasPtr){
      // keep last pointer target
    }else if(!fine){
      htX=box.w*0.5+Math.sin(t/1400)*box.w*0.26;
      htY=box.h*0.5+Math.sin(t/1900+1)*box.h*0.3;
    }else{
      htX=box.w*0.5; htY=box.h*0.38;
    }
    hX+=(htX-hX)*0.14; hY+=(htY-hY)*0.14;
    veil.style.setProperty('--hx',(hX-fx).toFixed(1)+'px');
    veil.style.setProperty('--hy',(hY-fy).toFixed(1)+'px');
    if(active){raf=requestAnimationFrame(loop)}
  }
  function kick(){if(!raf&&active){raf=requestAnimationFrame(loop)}}
  function onScroll(){compute();kick()}

  measure();compute();
  addEventListener('resize',function(){measure();compute()},{passive:true});
  addEventListener('load',function(){measure();compute()});
  addEventListener('scroll',onScroll,{passive:true});

  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){
      active=e.isIntersecting;
      if(active){
        measure();compute();kick();
        if(!swept){swept=true;if(sweep){setTimeout(function(){sweep.classList.add('on')},450)}}
      }
    });
  },{rootMargin:'120px 0px'});
  io.observe(fig);

  fig.addEventListener('pointermove',function(e){
    var r=stack.getBoundingClientRect();
    var lx=(e.clientX-r.left)/r.width, ly=(e.clientY-r.top)/r.height;
    if(e.pointerType==='touch'&&!down) return;
    tX=(lx-0.5)*2; tY=(ly-0.5)*2;
    htX=lx*box.w; htY=ly*box.h;
    hasPtr=true; lastMove=performance.now();
    kick();
  },{passive:true});
  fig.addEventListener('pointerdown',function(e){if(e.pointerType==='touch'){down=true}},{passive:true});
  addEventListener('pointerup',function(){down=false;hasPtr=false},{passive:true});
  addEventListener('pointercancel',function(){down=false;hasPtr=false},{passive:true});
  fig.addEventListener('pointerleave',function(e){if(e.pointerType!=='touch'){tX=0;tY=0;hasPtr=false;kick()}},{passive:true});

  function tilt(beta,gamma){
    var g=Math.max(-30,Math.min(30,gamma||0));
    var b=Math.max(-30,Math.min(30,(beta||0)-35));
    tX=g/30; tY=b/30; kick();
  }
  if('DeviceOrientationEvent' in window){
    if(typeof DeviceOrientationEvent.requestPermission==='function'){
      var ask=function(){
        DeviceOrientationEvent.requestPermission().then(function(s){
          if(s==='granted'){addEventListener('deviceorientation',function(e){tilt(e.beta,e.gamma)},{passive:true})}
        }).catch(function(){});
      };
      addEventListener('touchend',ask,{passive:true,once:true});
    }else{
      addEventListener('deviceorientation',function(e){tilt(e.beta,e.gamma)},{passive:true});
    }
  }
  kick();
})();
