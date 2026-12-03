(function(){
  var fig=document.querySelector('.about-photo');
  if(!fig) return;
  var stage=fig.querySelector('.fig-stage');
  var stack=fig.querySelector('.fig-stack');
  var canvas=fig.querySelector('.fig-shards');
  var glow=fig.querySelector('.fig-glow');
  var img=fig.querySelector('.fig-img');
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  var blocks=[].slice.call(document.querySelectorAll('.about-grid .reveal'));
  blocks.forEach(function(el,i){el.style.transitionDelay=(i*80)+'ms'});

  if(reduce||!stage||!stack||!canvas||!glow||!img) return;

  var raf=null, active=false;
  var tX=0,tY=0,sX=0,sY=0;      // pointer tilt targets / smoothed
  var tP=0,sP=0;                // scroll progress target / smoothed
  var geo={top:0,h:1}, box={w:180,h:580};
  var fine=window.matchMedia&&matchMedia('(pointer: fine)').matches;
  // shard pointer state (box-local coords)
  var hX=0,hY=0,htX=0,htY=0,down=false,hasPtr=false;

  var ctx=canvas.getContext('2d');
  var shards=[],cw=0,ch=0,builtW=0,builtH=0;

  function buildShards(){
    if(!img.naturalWidth||box.w<40||box.h<40) return;
    cw=box.w;ch=box.h;builtW=cw;builtH=ch;
    var dpr=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    // silhouette map so shards hug the body, not the whole rectangle
    var sw=26,sh=Math.max(10,Math.round(sw*ch/cw)),alpha=null;
    try{
      var oc=document.createElement('canvas');oc.width=sw;oc.height=sh;
      var octx=oc.getContext('2d',{willReadFrequently:true});
      octx.drawImage(img,0,0,sw,sh);
      alpha=octx.getImageData(0,0,sw,sh).data;
    }catch(e){alpha=null}
    function solid(x,y){
      if(!alpha) return true;
      var ax=Math.min(sw-2,Math.max(1,Math.floor(x/cw*sw)));
      var ay=Math.min(sh-2,Math.max(1,Math.floor(y/ch*sh)));
      var m=0;
      for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){
        var v=alpha[((ay+dy)*sw+(ax+dx))*4+3];if(v>m)m=v;
      }
      return m>90;
    }
    var cols=Math.max(7,Math.round(cw/21)),cellW=cw/cols;
    var rows=Math.max(10,Math.round(ch/cellW)),cellH=ch/rows;
    var pts=[],i,j;
    for(i=0;i<=rows;i++){var row=[];for(j=0;j<=cols;j++){
      var jx=(j===0||j===cols)?0:(Math.random()-0.5)*cellW*0.6;
      var jy=(i===0||i===rows)?0:(Math.random()-0.5)*cellH*0.6;
      row.push({x:j*cellW+jx,y:i*cellH+jy});
    }pts.push(row)}
    var shades=['#161616','#1a1a1a','#1e1c20','#141414','#221d24','#261b22'];
    var accents=['#4a1d36','#5c2342','#EC4899'];
    shards=[];
    function addTri(a,b,c){
      var cx=(a.x+b.x+c.x)/3,cy=(a.y+b.y+c.y)/3;
      if(!solid(cx,cy)) return;
      var color=Math.random()<0.045?accents[Math.floor(Math.random()*accents.length)]:shades[Math.floor(Math.random()*shades.length)];
      shards.push({
        rx:[a.x-cx,a.y-cy,b.x-cx,b.y-cy,c.x-cx,c.y-cy],
        cx:cx,cy:cy,
        ox:(Math.random()-0.5)*cw*0.9,oy:(Math.random()-0.5)*ch*0.3,
        rot:(Math.random()-0.5)*2,alpha:0,
        tox:0,toy:0,trot:0,talpha:1,
        spin:(Math.random()<0.5?-1:1)*(0.6+Math.random()*0.9),
        color:color
      });
    }
    for(i=0;i<rows;i++)for(j=0;j<cols;j++){
      var p00=pts[i][j],p01=pts[i][j+1],p10=pts[i+1][j],p11=pts[i+1][j+1];
      if(Math.random()<0.5){addTri(p00,p01,p11);addTri(p00,p11,p10)}
      else{addTri(p00,p01,p10);addTri(p01,p11,p10)}
    }
  }

  function drawShards(){
    if(!shards.length) return;
    ctx.clearRect(0,0,cw,ch);
    var R=Math.max(80,Math.min(150,cw*0.52)),R2=R*R,maxPush=cw*0.38;
    var ptr=down||hasPtr||!fine;
    for(var k=0;k<shards.length;k++){
      var s=shards[k];
      if(ptr){
        var dx=(s.cx+s.ox)-hX,dy=(s.cy+s.oy)-hY,d2=dx*dx+dy*dy;
        if(d2<R2){
          var d=Math.sqrt(d2)||1,f=1-d/R;f*=f;
          s.tox=dx/d*f*maxPush;s.toy=dy/d*f*maxPush;
          s.trot=s.spin*f*1.7;
          s.talpha=1-f*1.3;if(s.talpha<0)s.talpha=0;
        }else{s.tox=0;s.toy=0;s.trot=0;s.talpha=1}
      }else{s.tox=0;s.toy=0;s.trot=0;s.talpha=1}
      s.ox+=(s.tox-s.ox)*0.17;s.oy+=(s.toy-s.oy)*0.17;
      s.rot+=(s.trot-s.rot)*0.13;
      s.alpha+=(s.talpha-s.alpha)*0.16;
      if(s.alpha<0.012) continue;
      ctx.save();
      ctx.translate(s.cx+s.ox,s.cy+s.oy);
      ctx.rotate(s.rot);
      var sc=1.08*(0.45+0.55*s.alpha);
      ctx.scale(sc,sc);
      ctx.globalAlpha=s.alpha;
      ctx.fillStyle=s.color;
      ctx.beginPath();
      ctx.moveTo(s.rx[0],s.rx[1]);ctx.lineTo(s.rx[2],s.rx[3]);ctx.lineTo(s.rx[4],s.rx[5]);
      ctx.closePath();ctx.fill();
      ctx.restore();
    }
  }

  function measure(){
    var r=fig.getBoundingClientRect();
    geo.top=r.top+window.pageYOffset;
    geo.h=r.height||1;
    var b=stack.getBoundingClientRect();
    box.w=b.width||180;box.h=b.height||580;
    if(Math.abs(builtW-box.w)>6||Math.abs(builtH-box.h)>8) buildShards();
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
    // shard pointer target: real pointer wins; touch devices get a slow idle roam
    if(down||hasPtr){
      // keep last pointer target
    }else if(!fine){
      htX=box.w*0.5+Math.sin(t/1400)*box.w*0.26;
      htY=box.h*0.5+Math.sin(t/1900+1)*box.h*0.3;
    }
    hX+=(htX-hX)*0.14; hY+=(htY-hY)*0.14;
    drawShards();
    if(active){raf=requestAnimationFrame(loop)}
  }
  function kick(){if(!raf&&active){raf=requestAnimationFrame(loop)}}
  function onScroll(){compute();kick()}

  measure();
  if(img.complete&&img.naturalWidth){buildShards()}
  else{img.addEventListener('load',function(){measure();buildShards()},{once:true})}
  compute();
  addEventListener('resize',function(){measure();compute()},{passive:true});
  addEventListener('load',function(){measure();compute()});
  addEventListener('scroll',onScroll,{passive:true});

  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){
      active=e.isIntersecting;
      if(active){measure();compute();kick()}
    });
  },{rootMargin:'120px 0px'});
  io.observe(fig);

  fig.addEventListener('pointermove',function(e){
    var r=stack.getBoundingClientRect();
    var lx=(e.clientX-r.left)/r.width, ly=(e.clientY-r.top)/r.height;
    if(e.pointerType==='touch'&&!down) return;
    tX=(lx-0.5)*2; tY=(ly-0.5)*2;
    htX=lx*box.w; htY=ly*box.h;
    hasPtr=true;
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
