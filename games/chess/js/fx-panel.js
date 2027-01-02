/* ТОЛЬКО ДЛЯ ПРОБНОЙ ВЕРСИИ: панель, где видно и можно выключить каждую анимацию. В main не вливать. */
(function(){
'use strict';
var fx=Board2D.fx,KEY='chess-fx-trial';
try{Object.assign(fx,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}

function empty(){var b=[];for(var i=0;i<8;i++)b.push([null,null,null,null,null,null,null,null]);return b;}
function pos(list){var b=empty();list.split(' ').forEach(function(x){b[8-x[3]]['abcdefgh'.indexOf(x[2])]=x.slice(0,2);});return b;}
var START=pos('bRa8 bNb8 bBc8 bQd8 bKe8 bBf8 bNg8 bRh8 bPa7 bPb7 bPc7 bPd7 bPe7 bPf7 bPg7 bPh7 wPa2 wPb2 wPc2 wPd2 wPe2 wPf2 wPg2 wPh2 wRa1 wNb1 wBc1 wQd1 wKe1 wBf1 wNg1 wRh1');
var LIST=[
  ['move','Ход','фигура приподнимается и мягко встаёт, конь прыгает',function(v){
    v.draw(sc(pos('wKg1 wNf3 wRd1 bKg8')),{slides:[[7,6,5,5]]});
    setTimeout(function(){v.draw(sc(pos('wKg1 wNf3 wRd6 bKg8')),{slides:[[7,3,2,3]]});},800);}],
  ['take','Взятие','сбитая фигура отлетает, когда до неё дошли',function(v){
    v.draw(sc(pos('wKg1 wRd6 bKg8')),{slides:[[7,3,2,3]],burst:[2,3],taken:{p:'bN',r:2,c:3,dr:-5,dc:0}});}],
  ['check','Шах','король вздрагивает, от него идёт красное кольцо',function(v){
    v.draw(sc(pos('wKg1 wRd8 bKg8 bPf7 bPg7 bPh6'),{check:6}),{slides:[[7,3,0,3]]});}],
  ['fall','Мат или сдача','король проигравшего падает, потом показываются итоги',function(v){
    v.draw(sc(pos('wKg1 wRd8 bKg8 bPf7 bPg7 bPh7'),{check:6}),{slides:[[7,3,0,3]]});v.topple(0,6,450);}],
  ['promo','Превращение пешки','пешка доходит и вспыхивает новой фигурой',function(v){
    v.draw(sc(pos('wKg1 wQc8 bKh6')),{slides:[[1,2,0,2]],promo:'wP'});}],
  ['deal','Начало партии','фигуры встают по видам: пешки, ладьи, кони, слоны, ферзи, короли',function(v){v.draw(sc(START),{deal:true});}],
  ['pick','Выбор фигуры','выбранная фигура приподнята, точки ходов появляются плавно',function(v){
    v.draw(sc(pos('wKg1 wNf3 bKg8 bPe5'),{sel:{r:5,c:5},hints:{28:'cap',30:'go',35:'go',39:'go',51:'go',55:'go',60:'go'}}));}]
];
function sc(b,o){return Object.assign({board:b,flip:false,sel:null,hints:{},lastH:null,lastA:null,check:null,coach:null,fallen:null,theme:AceonChess.settings.theme},o||{});}

var css=document.createElement('style');
css.textContent='#fxp{position:fixed;right:10px;bottom:10px;z-index:900;width:min(330px,calc(100vw - 20px));max-height:78vh;overflow:auto;background:#020b16;border:2px solid #00e5ff;color:#d8f4ff;font:13px/1.4 Tahoma,Arial,sans-serif;}'+
 '#fxp>button{width:100%;padding:11px;border:0;background:#00344a;color:#fff;font:bold 13px Tahoma,Arial,sans-serif;cursor:pointer;}'+
 '#fxp.min div{display:none;}#fxp div{padding:8px 10px;border-top:1px solid #003355;display:grid;grid-template-columns:24px 1fr auto;gap:8px;align-items:center;}'+
 '#fxp small{display:block;color:#8fb6c8;font-size:12px;}#fxp input{width:20px;height:20px;}'+
 '#fxp div button{padding:9px 8px;background:#001a2a;border:1px solid #00e5ff;color:#00e5ff;font:12px Tahoma,Arial,sans-serif;cursor:pointer;}';
css.textContent+='@media (max-width:900px){#fxp{max-height:42vh;}}';document.head.appendChild(css);
var p=document.createElement('section');p.id='fxp';p.className='min';
var h=document.createElement('button');h.textContent='Анимации: посмотреть и выбрать';
h.onclick=function(){p.classList.toggle('min');};p.appendChild(h);
var timer=null;
LIST.forEach(function(x){
  var d=document.createElement('div');
  d.innerHTML='<input type="checkbox" id="fx-'+x[0]+'"><label for="fx-'+x[0]+'">'+x[1]+'<small>'+x[2]+'</small></label><button type="button">Показать</button>';
  var i=d.querySelector('input');i.checked=fx[x[0]];
  i.onchange=function(){fx[x[0]]=i.checked;try{localStorage.setItem(KEY,JSON.stringify(fx));}catch(e){}};
  d.querySelector('button').onclick=function(){
    if(Net.active()){h.textContent='Во время игры по сети показ выключен';return;}
    clearTimeout(timer);
    if(AceonChess.settings.view!=='2d')AceonChess.useView('2d');
    if(!document.body.classList.contains('screen-game'))AceonChess.showScreen('game');
    window.scrollTo(0,0);
    x[3](AceonChess.view());
    timer=setTimeout(function(){AceonChess.useView(AceonChess.settings.view);},2600);   // вернуть настоящую позицию
  };
  p.appendChild(d);
});
document.body.appendChild(p);
})();
