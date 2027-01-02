/* A.C.EON CHESS: набор фигур в SVG.
   Одинаково выглядит в любой ОС, чёткий на любом размере.
   Цвета задаются CSS-переменными в chess.css (--pw-*, --pb-*). */
(function(){
'use strict';

/* Фигура занимает почти всю клетку, её середина (по контуру) точно в точке 50,50:
   менять высоту можно только в обе стороны сразу. */

/* подставка: низ на высоте y, половина ширины w */
function base(y,w){
  return '<path class="pc-body" d="M'+(53-w)+' '+y+'h'+(2*w-6)+'a3 3 0 0 0 3-3v-3c0-4-3-7-7-7h-'+(2*w-14)+'c-4 0-7 3-7 7v3a3 3 0 0 0 3 3z"/>';
}

var SHAPES={
  P:base(83,28)+
    '<path class="pc-body" d="M30 70c3-9 9-14 12-20h16c3 6 9 11 12 20z"/>'+
    '<circle class="pc-body" cx="50" cy="32" r="15"/>'+
    '<rect class="pc-body" x="31" y="43" width="38" height="9" rx="4.5"/>',

  R:base(86,32)+
    '<path class="pc-body" d="M27 73l4-31h38l4 31z"/>'+
    '<path class="pc-body" d="M22 43V17a3 3 0 0 1 3-3h11v9h8v-9h12v9h8v-9h11a3 3 0 0 1 3 3v26z"/>'+
    '<path class="pc-line" d="M35 53h30M33.5 63h33"/>',

  N:base(88,32)+
    '<path class="pc-body" d="M28 75c-1-10 5-15 14-22-6 4-13 7-18 3-7-5-6-14 0-20 5-5 8-9 13-14l1-10 11 7c20 2 32 17 31 38-1 8-4 12-4 18z"/>'+
    '<circle class="pc-eye" cx="42" cy="33" r="3.5"/>'+
    '<path class="pc-line" d="M25 47c2 1 5 1 7 0M59 28c9 8 11 20 9 33"/>',

  B:base(89,31)+
    '<path class="pc-body" d="M29 76c4-8 9-13 12-19h18c3 6 8 11 12 19z"/>'+
    '<circle class="pc-body" cx="50" cy="17" r="6"/>'+
    '<path class="pc-body" d="M50 20c-19 8-26 22-18 33h36c8-11 1-25-18-33z"/>'+
    '<rect class="pc-body" x="31" y="50" width="38" height="9" rx="4.5"/>'+
    '<path class="pc-line" d="M59 29L47 42"/>',

  Q:base(90,33)+
    '<path class="pc-body" d="M26 77c5-10 7-18 8-28h32c1 10 3 18 8 28z"/>'+
    '<path class="pc-body" d="M24 51l-7-27 17 13 6-20 10 17 10-17 6 20 17-13-7 27z"/>'+
    '<circle class="pc-body" cx="17" cy="23" r="5"/><circle class="pc-body" cx="40" cy="15" r="5"/>'+
    '<circle class="pc-body" cx="60" cy="15" r="5"/><circle class="pc-body" cx="83" cy="23" r="5"/>'+
    '<path class="pc-line" d="M34 62h32"/>',

  K:base(92,33)+
    '<path class="pc-body" d="M26 79c5-10 7-18 8-28h32c1 10 3 18 8 28z"/>'+
    '<path class="pc-body" d="M45.5 8h9v8h8v9h-8v14h-9V25h-8v-9h8z"/>'+
    '<path class="pc-body" d="M26 53c-10-10-5-25 9-26 7 0 12 4 15 9 3-5 8-9 15-9 14 1 19 16 9 26z"/>'+
    '<path class="pc-line" d="M34 64h32M50 37v15"/>'
};

/* набор фигур-картинок (от Codex): если задан, вместо SVG рисуется <img>; 3D-доска его не использует */
var ART=null;
function setArt(base){ART=base||null;}

/* type: 'P','N','B','R','Q','K'; color: 'w'|'b' */
function svg(type,color){
  if(ART)return '<img class="pc pc-img pc-'+color+'" src="'+ART+color+'_'+type.toLowerCase()+'.webp?2" alt="" draggable="false">';
  return '<svg class="pc pc-'+color+'" viewBox="0 0 100 100" aria-hidden="true">'+SHAPES[type]+'</svg>';
}

window.ChessPieces={svg:svg,setArt:setArt,types:['K','Q','R','B','N','P']};
})();
