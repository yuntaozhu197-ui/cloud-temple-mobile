// Native landscape is used whenever the window is wide enough. In locked
// portrait webviews, all rendering happens in one rotated landscape stage.
const stage = document.getElementById('stage')
const button = document.getElementById('rotateBtn')
const sheet = document.querySelector('head style')
const original = sheet.textContent
export const view = {width:0,height:0,turn:0}
const edges=['top','right','bottom','left']
let direction=1
try { if(localStorage.getItem('ashport-turn')==='-1')direction=-1 }catch{}

// Apply the same CSS breakpoints, scale and safe areas as a real landscape
// viewport, including on older browsers without container queries.
function rotatedStyles(turn){
 return original
  .replace(/max-aspect-ratio:6\/5/g,'min-aspect-ratio:5/6')
  .replace(/\(max-(height|width):/g,(_,dim)=>dim==='height'?'(max-width:':'(max-height:')
  .replace(/orientation:(landscape|portrait)/g,(_,o)=>o==='landscape'?'orientation:portrait':'orientation:landscape')
  .replace(/(\d*\.?\d+)d?v([wh])\b/g,(_,n,axis)=>'calc('+n+' * var(--game-'+axis+'))')
  .replace(/safe-area-inset-(top|right|bottom|left)/g,(_,edge)=>'safe-area-inset-'+edges[(edges.indexOf(edge)+4+turn)%4])
}
export function display(mobile){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
 const turn=mobile&&w<h?direction:0
 const width=turn?h:w,height=turn?w:h
 const changed=view.turn!==turn
 if(changed)sheet.textContent=turn?rotatedStyles(turn):original
 Object.assign(view,{width,height,turn})
 stage.style.width=width+'px'
 stage.style.height=height+'px'
 document.documentElement.style.setProperty('--game-w',width/100+'px')
 document.documentElement.style.setProperty('--game-h',height/100+'px')
 stage.style.transform=turn===1?'translateX('+w+'px) rotate(90deg)':turn===-1?'translateY('+h+'px) rotate(-90deg)':'none'
 button.hidden=!turn
 return changed
}
export function reverseTurn(){
 direction=-direction
 try{localStorage.setItem('ashport-turn',String(direction))}catch{}
}
export function localDelta(dx,dy){
 return view.turn?[view.turn*dy,-view.turn*dx]:[dx,dy]
}
export function watchDisplay(redraw){
 let frame,settle
 function schedule(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(redraw)
  clearTimeout(settle)
  settle=setTimeout(redraw,320)
 }
 for(const type of ['resize','orientationchange','pageshow'])window.addEventListener(type,schedule)
 document.addEventListener('fullscreenchange',schedule)
 window.visualViewport?.addEventListener('resize',schedule)
 window.screen?.orientation?.addEventListener?.('change',schedule)
}
