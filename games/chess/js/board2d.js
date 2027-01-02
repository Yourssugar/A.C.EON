/* A.C.EON CHESS: доска в 2D (клетки DOM + фигуры SVG).

   Это сменный модуль отрисовки. 3D-доска должна дать тот же интерфейс,
   тогда игре (chess.js) всё равно, какая доска подключена:

   var view = Board2D(element)
   view.el                    элемент, на который вешаются pointer-события
   view.draw(scene, anim)     нарисовать позицию
   view.squareAt(x, y)        клетка под точкой экрана: {r,c} или null
   view.cellSize()            размер клетки в px (для фигуры под пальцем)
   view.lift(r, c, on)        фигура поднята (её тащат)
   view.over(r, c)            подсветить клетку под пальцем (null снимает)

   scene: {board, flip, sel:{r,c}|null, hints:{r*8+c:'go'|'cap'}, lastH, lastA, check:r*8+c|null,
           coach:{r,c,tr,tc}|null  подсказка: откуда и куда ходить}
   anim:  {slides:[[r,c,tr,tc],...], burst:[r,c]}  ход и вспышка взятия;
          только для 2D: taken:{p,r,c,dr,dc} взятая фигура и откуда пришёл удар, promo:'wP' превратившаяся пешка,
          drop:[r,c] фигуру поставили рукой, back:{r,c,x,y} бросили мимо (точка экрана), deal:true расстановка
   view.topple(r, c, ms)      король падает (мат или сдача); scene.fallen:r*8+c держит его лежащим

   view.dealing()             сколько мс ещё идёт расстановка

   Какие анимации включены: Board2D.fx */
(function(){
'use strict';

function reducedMotion(){return window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;}
function pieceSvg(p){return ChessPieces.svg(p[1],p[0]);}

var FX={move:true,take:true,check:true,fall:true,deal:true,pick:true,promo:true};

/* расстановка: когда выходит каждый вид фигур, мс */
var DEAL_MS=2050,DEAL_AT={P:0,R:520,N:790,B:1060,Q:1360,K:1660};
function HOME(r,c){return r===1?'bP':r===6?'wP':r===0?'b'+'RNBQKBNR'[c]:r===7?'w'+'RNBQKBNR'[c]:null;}

window.Board2D=function(el){
  var flip=false,overEl=null,dealEnd=0;

  function cell(r,c){return el.querySelector('.ch-cell[data-r="'+r+'"][data-c="'+c+'"]');}

  function draw(s,anim){
    flip=!!s.flip;
    el.classList.toggle('fx-pick',FX.pick);
    var html='';
    function on(last,r,c){return last&&((last.r===r&&last.c===c)||(last.tr===r&&last.tc===c));}
    for(var vr=0;vr<8;vr++)for(var vc=0;vc<8;vc++){
      var r=flip?7-vr:vr,c=flip?7-vc:vc,i=r*8+c,p=s.board[r][c];
      var cls='ch-cell '+((r+c)%2===0?'ch-light':'ch-dark');
      if(s.sel&&s.sel.r===r&&s.sel.c===c)cls+=' ch-sel';
      if(s.hints&&s.hints[i])cls+=' ch-hint'+(s.hints[i]==='cap'?' ch-cap':'');
      if(on(s.lastH,r,c))cls+=' ch-last-h';
      if(on(s.lastA,r,c))cls+=' ch-last-a';
      if(i===s.check)cls+=' ch-check';
      if(s.coach&&s.coach.r===r&&s.coach.c===c)cls+=' ch-coach-from';
      if(s.coach&&s.coach.tr===r&&s.coach.tc===c)cls+=' ch-coach-to';
      html+='<div class="'+cls+'" data-r="'+r+'" data-c="'+c+'">';
      if(p)html+='<div class="ch-pw'+(i===s.fallen&&FX.fall?' ch-fallen':'')+'">'+pieceSvg(p)+'</div>';
      if(vc===0)html+='<span class="ch-lbl ch-lbl-r">'+(8-r)+'</span>';
      if(vr===7)html+='<span class="ch-lbl ch-lbl-c">'+'abcdefgh'[c]+'</span>';
      html+='</div>';
    }
    el.innerHTML=html;
    overEl=null;
    if(reducedMotion())return;
    if(anim&&anim.deal&&FX.deal)dealEnd=performance.now()+DEAL_MS;
    if(dealing())deal(s);
    if(anim)play(s,anim);
  }

  function play(s,anim){
    var ms=0;
    (anim.slides||[]).forEach(function(m){ms=Math.max(ms,slide(m[0],m[1],m[2],m[3],s.board[m[2]][m[3]]));});
    var hit=Math.max(0,ms-70);                       // удар чуть раньше, чем фигура встала
    if(anim.drop&&FX.move)fx(anim.drop[0],anim.drop[1],'fx-land',0);
    if(anim.taken&&FX.take)knock(anim.taken,hit);
    if(anim.burst)burst(anim.burst[0],anim.burst[1],FX.take?hit:180);
    if(anim.promo&&FX.promo)promote(anim.slides&&anim.slides[0],anim.drop,anim.promo,ms);
    if(s.check!=null&&FX.check)alarm(s.check>>3,s.check&7,hit);
    if(anim.back&&FX.move)goBack(anim.back);
  }

  /* эффект на самой фигуре; обёртку .ch-pw в это время двигает ход */
  function fx(r,c,cls,delay,ms){
    var e=cell(r,c),pc=e&&e.querySelector('.ch-pw:not(.ch-taken) .pc:not(.fx-pawn)');if(!pc)return null;
    pc.style.animationDelay=delay+'ms';
    if(ms)pc.style.animationDuration=ms+'ms';
    pc.classList.add(cls);
    return pc;
  }

  /* фигура стартует со старой клетки и доезжает до новой; возвращает время в пути */
  function slide(r,c,tr,tc,p){
    var dst=cell(tr,tc),pw=dst&&dst.querySelector('.ch-pw');if(!pw)return 0;
    var k=flip?-1:1,ms=FX.move?Math.round(Math.min(420,210+30*Math.hypot(tr-r,tc-c))):240;
    pw.style.transform='translate('+((c-tc)*k*100)+'%,'+((r-tr)*k*100)+'%)';
    pw.getBoundingClientRect();
    pw.style.transitionDuration=ms+'ms';
    pw.classList.add('moving');
    pw.style.transform='';
    pw.addEventListener('transitionend',function(){pw.classList.remove('moving');},{once:true});
    if(FX.move)fx(tr,tc,p&&p[1]==='N'?'fx-jump':'fx-hop',0,ms+110);
    return ms;
  }

  /* взятая фигура стоит, пока до неё не дошли, потом отлетает по направлению удара */
  function knock(t,delay){
    var e=cell(t.r,t.c);if(!e)return;
    var k=flip?-1:1,len=Math.hypot(t.dr,t.dc)||1,x=t.dc/len*k,y=t.dr/len*k,d=document.createElement('div');
    d.className='ch-pw ch-taken';
    d.style.cssText='--kx:'+(x*85).toFixed(0)+'%;--ky:'+(y*85-18).toFixed(0)+'%;--kr:'+(x<0?-75:75)+'deg;animation-delay:'+delay+'ms';
    d.innerHTML=pieceSvg(t.p);
    d.addEventListener('animationend',function(){d.remove();});
    e.appendChild(d);
  }

  /* шах: король вздрагивает, от него расходится кольцо */
  function alarm(r,c,delay){
    fx(r,c,'fx-shake',delay);
    var d=document.createElement('span');d.className='ch-alarm';d.style.animationDelay=delay+'ms';
    d.addEventListener('animationend',function(){d.remove();});
    cell(r,c).appendChild(d);
  }

  /* до последней горизонтали едет пешка и только там становится новой фигурой */
  function promote(m,drop,pawn,ms){
    var r=m?m[2]:drop&&drop[0],c=m?m[3]:drop&&drop[1];if(r==null)return;
    var pc=fx(r,c,'fx-promo',ms);if(!pc)return;
    pc.classList.remove('fx-hop','fx-jump','fx-land');pc.style.animationDuration='';
    var box=document.createElement('div');box.innerHTML=pieceSvg(pawn);
    var old=box.firstChild;old.classList.add('fx-pawn');old.style.animationDelay=ms+'ms';
    old.addEventListener('animationend',function(){old.remove();});
    pc.parentNode.appendChild(old);
  }

  /* фигуру бросили мимо: она возвращается на свою клетку из точки, где её отпустили */
  function goBack(b){
    var e=cell(b.r,b.c),pw=e&&e.querySelector('.ch-pw');if(!pw)return;
    var q=e.getBoundingClientRect();
    pw.style.transform='translate('+(b.x-q.left-q.width/2)+'px,'+(b.y-q.top-q.height/2)+'px)';
    pw.getBoundingClientRect();
    pw.classList.add('moving');
    pw.style.transform='';
    pw.addEventListener('transitionend',function(){pw.classList.remove('moving');},{once:true});
  }

  /* начало партии: фигуры выходят по видам, король последним. Ждать конца не нужно:
     если доску перерисовали раньше (выбор фигуры, ход соперника), остальные выходят дальше с того же места */
  function dealing(){return Math.max(0,dealEnd-performance.now());}
  function deal(s){
    var gone=DEAL_MS-dealing();
    el.querySelectorAll('.ch-cell').forEach(function(e){
      var r=+e.dataset.r,c=+e.dataset.c,p=s.board[r][c],pc=e.querySelector('.ch-pw:not(.ch-taken) .pc');
      if(!pc||p!==HOME(r,c)||e.classList.contains('ch-sel'))return;
      var mid=Math.abs(c-3.5)-.5;                       // пешки от середины к краям, парные фигуры почти вместе
      pc.style.animationDelay=Math.round(DEAL_AT[p[1]]+(p[1]==='P'?mid*75:c>3?60:0)-gone)+'ms';
      pc.classList.add('fx-deal');
    });
  }

  function topple(r,c,delay){
    if(!FX.fall||reducedMotion())return false;
    var e=cell(r,c),pw=e&&e.querySelector('.ch-pw:not(.ch-taken)');if(!pw)return false;
    pw.style.animationDelay=delay+'ms';pw.classList.add('fx-fall');
    return true;
  }

  /* вспышка на клетке взятия */
  function burst(r,c,delay){
    var dst=cell(r,c);if(!dst)return;
    var wrap=document.createElement('div');wrap.className='ch-burst';
    var html='<span class="ch-ring"></span>';
    for(var i=0;i<12;i++){
      var a=i/12*Math.PI*2+Math.random()*0.4,d=6+Math.random()*5;   // в cqw, клетка = 12.5cqw
      html+='<i style="--dx:'+(Math.cos(a)*d).toFixed(1)+'cqw;--dy:'+(Math.sin(a)*d).toFixed(1)+'cqw"></i>';
    }
    wrap.innerHTML=html;
    setTimeout(function(){dst.appendChild(wrap);},delay);
    setTimeout(function(){wrap.remove();},delay+720);
  }

  function squareAt(x,y){
    var b=el.getBoundingClientRect();
    if(x<b.left||y<b.top||x>=b.right||y>=b.bottom)return null;
    var cs=getComputedStyle(el),bw=parseFloat(cs.borderLeftWidth)||0;
    var size=(b.width-2*bw)/8;
    var vc=Math.floor((x-b.left-bw)/size),vr=Math.floor((y-b.top-bw)/size);
    if(vc<0||vc>7||vr<0||vr>7)return null;
    return flip?{r:7-vr,c:7-vc}:{r:vr,c:vc};
  }
  function cellSize(){var e=el.querySelector('.ch-cell');return e?e.getBoundingClientRect().width:40;}
  function lift(r,c,on){var e=cell(r,c),pw=e&&e.querySelector('.ch-pw:not(.ch-taken)');if(pw)pw.classList.toggle('lifted',!!on);}
  function over(r,c){
    var e=r==null?null:cell(r,c);
    if(e&&!e.classList.contains('ch-hint'))e=null;
    if(e===overEl)return;
    if(overEl)overEl.classList.remove('ch-over');
    if(e)e.classList.add('ch-over');
    overEl=e;
  }

  return {el:el,draw:draw,squareAt:squareAt,cellSize:cellSize,lift:lift,over:over,topple:topple,dealing:dealing};
};
Board2D.fx=FX;
})();
