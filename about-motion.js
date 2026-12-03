(function(){
  var fig=document.querySelector('.about-photo');
  var img=fig?fig.querySelector('img'):null;
  var frame=fig?fig.querySelector('.ap-frame'):null;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  // staggered reveal for the text blocks (app.js adds the .in class)
  var blocks=[].slice.call(document.querySelectorAll('.about-grid .reveal'));
  blocks.forEach(function(el,i){el.style.transitionDelay=(i*80)+'ms'});

  if(reduce||!fig||!frame||!img) return;

  var raf=null, active=false;
  var sT=0,tT=0,sX=0,tX=0,sY=0,tY=0;
  var geo={top:0,h:1};
  var fine=window.matchMedia&&matchMedia('(pointer: fine)').matches;

  function measure(){
    var r=fig.getBoundingClientRect();
    geo.top=r.top+window.pageYOffset;
    geo.h=r.height||1;
  }
  function compute(){
    var y=window.pageYOffset, vh=window.innerHeight;
    var p=(y+vh-geo.top)/(vh+geo.h);
    p=p<0?0:p>1?1:p;
    tT=(1-p)*22;
  }
  function loop(){
    raf=null;
    var k=0.12;
    sT+=(tT-sT)*k; sX+=(tX-sX)*k; sY+=(tY-sY)*k;
    img.style.transform='translate3d(0,'+sT.toFixed(2)+'px,0) scale(1.12)';
    frame.style.transform='rotateX('+(-sY).toFixed(2)+'deg) rotateY('+sX.toFixed(2)+'deg) translate3d('+(sX*0.5).toFixed(2)+'px,'+(sY*0.4).toFixed(2)+'px,0)';
    if(active||Math.abs(tT-sT)>0.05||Math.abs(tX-sX)>0.02||Math.abs(tY-sY)>0.02){raf=requestAnimationFrame(loop)}else{raf=null}
  }
  function kick(){if(!raf&&active){raf=requestAnimationFrame(loop)}}
  function onScroll(){compute();kick()}

  measure();
  compute();
  addEventListener('resize',function(){measure();compute()},{passive:true});
  addEventListener('load',function(){measure();compute()});
  addEventListener('scroll',onScroll,{passive:true});

  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){
      active=e.isIntersecting;
      if(active){measure();compute();kick()}
    });
  },{rootMargin:'200px 0px'});
  io.observe(fig);

  if(fine){
    fig.addEventListener('pointermove',function(e){
      var r=fig.getBoundingClientRect();
      tX=((e.clientX-r.left)/r.width-0.5)*7;
      tY=((e.clientY-r.top)/r.height-0.5)*7;
      kick();
    },{passive:true});
    fig.addEventListener('pointerleave',function(){tX=0;tY=0;kick()},{passive:true});
  }

  function tilt(beta,gamma){
    var g=Math.max(-30,Math.min(30,gamma||0));
    var b=Math.max(-30,Math.min(30,(beta||0)-35));

    tX=g/30*5; tY=b/30*5; kick();
  }
  if('DeviceOrientationEvent' in window){
    if(typeof DeviceOrientationEvent.requestPermission==='function'){
      var ask=function(){
        DeviceOrientationEvent.requestPermission().then(function(s){
          if(s==='granted'){
            addEventListener('deviceorientation',function(e){tilt(e.beta,e.gamma)},{passive:true});
          }
        }).catch(function(){});
      };
      addEventListener('touchend',ask,{passive:true,once:true});
    }else{
      addEventListener('deviceorientation',function(e){tilt(e.beta,e.gamma)},{passive:true});
    }
  }
  kick();
})();
