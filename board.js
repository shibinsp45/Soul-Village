// The vision board for 2027: one sheet to lay things out on by hand. Photos and words are added with a tap, moved with a finger, made larger or turned with two, and the whole is kept as a picture or a PDF.
// It opens with empty frames that wait for a photo, so that nobody stands before a blank page. It stays on this device (IndexedDB) and nothing is uploaded.
import {picture,load,cover,mayShare,hand,openDesk,blobOf} from './keep.js';
// Everything is measured in thousandths of the width of the board, from its middle.
const UNIT=1000,EDGE=46,PHOTOS=20,LONG=1100,SIZES={phone:16/9,page:297/210},FILE='My-2027-vision-board';
const FONTS={hand:['Brush','400 100px "Caveat Brush"',1.06],title:['Serif','400 100px Gloock',1.16],script:['Script','400 120px Waterfall',1.02],plain:['Clean','650 92px Urbanist',1.22]};
const INKS=[['Cream','#fff6e2'],['Gold','#ffd27a'],['Coral','#ff9b85'],['Pink','#ffc6d3'],['Mint','#b5e3c9'],['Sky','#b9d1ff'],['Blue','#3148c9'],['Navy','#17184f']];
const BACKS={lights:['Lights','#1b2568'],sea:['Night sea','#1a2a63'],cream:['Cream','#f6eddb'],white:['White','#ffffff'],blush:['Blush','#f6cdcf'],sage:['Sage','#cddfca'],sky:['Sky','#cfe0ff'],plum:['Plum','#3b1f52']};
const LOOKS=['print','plain','round'];
const sheet=(w,h,draw)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));draw(c.getContext('2d'));return c};
const dark=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);return .3*r+.59*g+.11*b<.55},fontOf=i=>FONTS[i.font][1]+',Yomogi,"Noto Sans Malayalam",sans-serif',limit=(v,a,b)=>Math.min(b,Math.max(a,v));

const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>',ICON={
 photo:'<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="m4 16 4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="15.5" cy="9.3" r="1.3"/>',text:'<path d="M5.5 7.5v-2h13v2M12 5.5v13M9.5 18.5h5"/>',back:'<path d="M12 4a8 8 0 1 0 0 16c1.6 0 1.9-1.2 1.2-2.2-.8-1.2 0-2.6 1.6-2.6H17a3 3 0 0 0 3-3C20 7.5 16.4 4 12 4Z"/><path d="M7.7 12h.01M10 8h.01M14.7 8h.01"/>',
 edit:'<path d="m5 19 1-4L16.5 4.500l3 3L9 18Z"/>',look:'<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M8 7h8v8H8Z"/>',note:'<path d="M4.5 5h15v11h-8l-4 3.500V16h-3Z"/>',swap:'<path d="M5 9.500A7.5 7.5 0 0 1 18.5 8M19 4.500V8h-3.500M19 14.500A7.5 7.5 0 0 1 5.5 16M5 19.500V16h3.5"/>',
 front:'<path d="M8.5 8.500h11v11h-11Z"/><path d="M4.5 15V4.500H15"/>',copy:'<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M5 14.500v-8A1.5 1.5 0 0 1 6.5 5h8M14 11.500v5M11.5 14h5"/>',off:'<path d="M5 7h14M9.5 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.3 10.500v5.500M13.7 10.500v5.5"/>',undo:'<path d="M8 5 4 9l4 4M4.5 9H14a5 5 0 0 1 0 10h-3"/>',redo:'<path d="m16 5 4 4-4 4M19.5 9H10a5 5 0 0 0 0 10h3"/>',turn:'<path d="M6 18 18 6M12 6h6v6M12 18H6v-6"/>'};
const desk=$('#recapDesk'),tool=(id,pic,label)=>'<button type="button" id="'+id+'">'+icon(ICON[pic])+'<span>'+label+'</span></button>';
const chips=(name,label,list)=>'<fieldset class="chips27 '+name+'27"><legend>'+label+'</legend>'+list.map(([id,say,style])=>'<label title="'+say+'"><input type="radio" name="'+name+'27" value="'+id+'" aria-label="'+say+'"><span style="'+style+'">'+(name==='font'?say:'')+'</span></label>').join('')+'</fieldset>';
desk.classList.add('board27');
desk.innerHTML='<h2>Your 2027 vision board</h2><div class="top27"><button type="button" id="undo27" aria-label="Undo">'+icon(ICON.undo)+'</button><button type="button" id="redo27" aria-label="Redo">'+icon(ICON.redo)+'</button><button type="button" class="button" id="save27">Save</button></div>'+
 '<div class="area27"><div class="wall27" role="group" aria-label="The board" aria-describedby="keys27"><canvas aria-hidden="true"></canvas></div><i class="mid27 across" hidden></i><i class="mid27 down" hidden></i><div class="held27" hidden><i class="grip27" aria-hidden="true">'+icon(ICON.turn)+'</i></div></div>'+
 '<p id="keys27" class="only27">With a keyboard: arrows move, plus and minus change the size, square brackets turn, Enter edits, Delete removes.</p><p id="say27" role="status"></p>'+
 '<div class="sheet27" id="words27" hidden><label><span>Your words</span><textarea id="text27" rows="2" maxlength="160"></textarea></label><div class="dress27">'+chips('font','Writing',Object.entries(FONTS).map(([id,[say,font]])=>[id,say,'font:'+font.replace(/\d+px/,'1.15rem')+',sans-serif']))+chips('ink','Colour',INKS.map(([say,c])=>[c,say,'background:'+c]))+'<label class="paper27"><input type="checkbox" id="paper27"><span>On a paper note</span></label></div><button type="button" class="button" id="done27">Done</button></div>'+
 '<div class="sheet27 low" id="look27" hidden>'+chips('back','Background',Object.entries(BACKS).map(([id,[say,c]])=>[id,say,'background:'+(id==='lights'?'radial-gradient(circle at 25% 22%,#ffe3a6 0 9%,#0000 11%),radial-gradient(circle at 60% 27%,#ffe3a6 0 9%,#0000 11%),':id==='sea'?'linear-gradient(#1a2a63 55%,#d99a5b 56%,#101a44 62%),':'')+c]))+chips('size','Size',[['phone','Phone screen','aspect-ratio:9/16'],['page','A4 page','aspect-ratio:210/297']])+'<button type="button" class="textBtn" id="fresh27">Start again</button></div>'+
 '<div class="bar27" id="tools27" role="toolbar" aria-label="Add to the board">'+tool('addPhoto27','photo','Photo')+tool('addText27','text','Text')+tool('addBack27','back','Background')+'</div>'+
 '<div class="bar27" id="acts27" role="toolbar" aria-label="Change what is selected" hidden>'+tool('edit27','edit','Edit')+tool('swap27','swap','Change')+tool('frame27','look','Frame')+tool('note27','note','Caption')+tool('copy27','copy','Copy')+tool('front27','front','To front')+tool('off27','off','Delete')+'</div>'+
 '<input type="file" id="files27" accept="image/*" multiple tabindex="-1" aria-hidden="true">';
const area=$('.area27'),wall=$('.wall27'),floor=$('canvas',wall),frame=$('.held27'),says=$('#say27'),words=$('#words27'),look=$('#look27'),text=$('#text27'),files=$('#files27'),across=$('.mid27.across'),down=$('.mid27.down');

// ---- What is on the board: photos and words, the last one on top. `s` is its size, `r` how far it is turned.
let id=0;const bit=o=>({id:++id,x:0,y:0,s:1,r:0,...o}),photo=o=>bit({kind:'photo',a:1,look:'print',note:'',...o}),say=(text,o)=>bit({kind:'text',text,font:'hand',ink:'#ffd27a',paper:false,...o});
const starter=()=>({size:'phone',back:'lights',items:[
 photo({x:-235,y:-540,s:1,r:-.055,a:1.1}),photo({x:245,y:-590,s:.93,r:.035,a:.78,look:'plain'}),say('Tap to write a goal',{x:240,y:-285,s:.47,r:.03,ink:'#ffc6d3',paper:true,hint:true}),
 say('My 2027',{y:-45,s:1.45,font:'title',ink:'#fff6e2'}),
 photo({x:-255,y:290,s:.86,a:1,look:'round'}),photo({x:225,y:365,s:1.06,r:.045,a:1.14}),say('And one more',{x:-240,y:640,s:.52,r:-.04,ink:'#b9d1ff',paper:true,hint:true})]});
let state=starter(),on=null,past=[],future=[];const copy=s=>({...s,items:s.items.map(i=>({...i}))});let held=copy(state);
const mine=i=>i.kind==='photo'?!!i.pic:!i.hint&&!!i.text.trim(),own=()=>state.items.some(i=>mine(i)&&i.text!=='My 2027');

// ---- Each thing is drawn once as it is, for the board on the screen and, larger, for the finished picture: what is kept looks like what was laid out.
const pen=sheet(1,1,()=>{}).getContext('2d');
function broken(g,line,wide){const out=[''];for(const w of line.split(/\s+/)){const t=out.at(-1)?out.at(-1)+' '+w:w;if(out.at(-1)&&g.measureText(t).width>wide)out.push(w);else out[out.length-1]=t}return out}
function shape(i){
 if(i.kind==='photo'){
  const w=440,rim=i.look==='print'?20:0,iw=w-2*rim,ih=i.look==='round'?iw:iw*i.a;let lines=[];if(rim&&i.note){pen.font='400 44px "Caveat Brush",Yomogi,"Noto Sans Malayalam",sans-serif';lines=broken(pen,i.note,iw-8).slice(0,3)}
  return {w,h:rim+ih+(rim?lines.length?lines.length*46+30:rim*2.2:0),rim,iw,ih,lines}
 }
 pen.font=fontOf(i);const size=parseInt(FONTS[i.font][1].match(/(\d+)px/)[1]),lines=(i.text||' ').split('\n').flatMap(l=>broken(pen,l,980)),step=size*FONTS[i.font][2],pad=i.paper?58:14;
 return {w:Math.max(60,...lines.map(l=>pen.measureText(l).width))+2*pad+(i.font==='script'?40:0),h:lines.length*step+2*pad,lines,step,pad}
}
function art(i,k,bare){
 const m=shape(i);return sheet((m.w+2*EDGE)*k,(m.h+2*EDGE)*k,g=>{
  g.imageSmoothingQuality='high';g.scale(k,k);g.translate(EDGE,EDGE);const night=dark(BACKS[state.back][1]),shade=(blur=22)=>{g.shadowColor=night?'rgba(2,4,24,.55)':'rgba(40,30,60,.32)';g.shadowBlur=blur*k;g.shadowOffsetY=8*k},flat=()=>{g.shadowColor='transparent'};
  if(i.kind==='photo'){
   const box=()=>{g.beginPath();if(i.look==='round')g.ellipse(m.w/2,m.ih/2,m.iw/2,m.ih/2,0,0,7);else g.rect(m.rim,m.rim,m.iw,m.ih)};
   if(!i.pic){
    if(bare)return;g.beginPath();i.look==='round'?g.ellipse(m.w/2,m.h/2,m.w/2-3,m.h/2-3,0,0,7):g.roundRect(3,3,m.w-6,m.h-6,16);g.fillStyle=night?'rgba(255,255,255,.1)':'rgba(23,24,79,.07)';g.fill();g.setLineDash([16,12]);g.lineWidth=5;g.strokeStyle=night?'rgba(255,255,255,.62)':'rgba(23,24,79,.5)';g.stroke();g.setLineDash([]);
    g.strokeStyle=g.fillStyle=night?'#ffd27a':'#3148c9';g.lineWidth=11;g.lineCap='round';const x=m.w/2,y=m.h/2-24;g.beginPath();g.moveTo(x-34,y);g.lineTo(x+34,y);g.moveTo(x,y-34);g.lineTo(x,y+34);g.stroke();g.font='650 43px Urbanist,sans-serif';g.textAlign='center';g.fillStyle=night?'#fff':'#17184f';g.fillText('Add a photo',x,y+92);return
   }
   shade();g.fillStyle='#fffdf6';if(m.rim)g.fillRect(0,0,m.w,m.h);else{box();g.fill()}flat();g.save();box();g.clip();cover(g,i.pic,m.w/2-m.iw/2,i.look==='round'?0:m.rim,m.iw,m.ih,.5,.42);g.restore();
   if(m.lines.length){g.font='400 44px "Caveat Brush",Yomogi,"Noto Sans Malayalam",sans-serif';g.fillStyle='#17184f';g.textAlign='center';m.lines.forEach((l,n)=>g.fillText(l,m.w/2,m.rim+m.ih+52+n*46))}return
  }
  if(bare&&i.hint)return;const ink=i.paper?dark(i.ink)?'#fff6e2':'#17184f':i.ink;
  if(i.paper){shade();g.fillStyle=i.ink;g.fillRect(0,0,m.w,m.h);flat();const l=g.createLinearGradient(0,0,0,m.h);l.addColorStop(0,'rgba(255,255,255,.22)');l.addColorStop(.4,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(60,30,20,.08)');g.fillStyle=l;g.fillRect(0,0,m.w,m.h)}
  g.font=fontOf(i);g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;g.globalAlpha=i.hint?.72:1;m.lines.forEach((l,n)=>g.fillText(l,m.w/2,m.pad+(n+.53)*m.step))
 })
}
const some=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};let sea=null;
// The board itself. `lights` is midnight blue felt with a string of lamps over it.
function ground(g,w,h){
 const c=BACKS[state.back][1],k=w/UNIT;g.fillStyle=c;g.fillRect(0,0,w,h);
 if(state.back==='sea'&&sea)cover(g,sea,0,0,w,h,.5,.6);
 if(state.back!=='lights')return;
 const l=g.createRadialGradient(w/2,h*.44,w*.1,w/2,h*.44,h*.75);l.addColorStop(0,'#2c3b94');l.addColorStop(.55,'#1a2366');l.addColorStop(1,'#0e1346');g.fillStyle=l;g.fillRect(0,0,w,h);
 g.lineWidth=1.4*k;for(let i=0;i<5200;i++){const x=some(i)*w,y=some(i+.37)*h,a=some(i+.71)*6.283;g.strokeStyle=i%2?'rgba(158,178,255,.075)':'rgba(3,6,36,.17)';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*14*k,y+Math.sin(a)*14*k);g.stroke()}
 const wire=x=>{const u=(x/435+.35)%1;return 22+74*4*u*(1-u)};g.strokeStyle='#070b2c';g.lineWidth=4*k;g.beginPath();for(let x=-10;x<=1010;x+=6)g.lineTo(x*k,wire(x+10)*k);g.stroke();
 for(let x=24;x<1000;x+=68){const X=x*k,Y=(wire(x+10)+14)*k,o=g.createRadialGradient(X,Y,0,X,Y,54*k);o.addColorStop(0,'rgba(255,214,130,.6)');o.addColorStop(.3,'rgba(255,190,90,.2)');o.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=o;g.fillRect(X-54*k,Y-54*k,108*k,108*k);g.fillStyle='#ffe9b8';g.beginPath();g.ellipse(X,Y,7.5*k,11*k,0,0,7);g.fill()}
}
function finished(w=1620){
 const h=Math.round(w*SIZES[state.size]),k=w/UNIT;return sheet(w,h,g=>{ground(g,w,h);for(const i of state.items){if(!mine(i))continue;const a=art(i,Math.min(3,k*i.s),true),n=i.s*k/Math.min(3,k*i.s);g.save();g.translate(w/2+i.x*k,h/2+i.y*k);g.rotate(i.r);g.scale(n,n);g.drawImage(a,-a.width/2,-a.height/2);g.restore();a.width=a.height=0}})
}

// ---- The board on the screen.
const nodes=new Map();let px=.3,wide=0,high=0;
function place(i){
 const n=nodes.get(i.id),m=n.shape,w=m.w*i.s*px,h=m.h*i.s*px,t='translate('+(wide/2+i.x*px-w/2).toFixed(2)+'px,'+(high/2+i.y*px-h/2).toFixed(2)+'px) rotate('+i.r.toFixed(4)+'rad)';
 Object.assign(n.style,{width:w+'px',height:h+'px',transform:t});n.style.setProperty('--edge',EDGE*i.s*px+'px');if(i===on)Object.assign(frame.style,{left:wall.offsetLeft+'px',top:wall.offsetTop+'px',width:w+'px',height:h+'px',transform:t})
}
const nameOf=i=>i.kind==='text'?(i.hint?'Empty note, ':'Words, ')+i.text:i.pic?'Photo'+(i.note?', '+i.note:''):'Empty frame. Add a photo';
function render(){
 const fine=Math.min(2,devicePixelRatio||1);
 for(const [k,n] of nodes)if(!state.items.some(i=>i.id===k)){n.remove();nodes.delete(k)}
 state.items.forEach((i,z)=>{
  let n=nodes.get(i.id);if(!n){n=document.createElement('div');n.className='bit27';n.tabIndex=0;n.setAttribute('role','button');n.dataset.id=i.id;nodes.set(i.id,n);wall.append(n)}
  const k=limit(i.s*px*fine,.05,3),now=[i.kind,i.text,i.font,i.ink,i.paper,i.hint,i.look,i.note,i.a,dark(BACKS[state.back][1]),Math.round(Math.log(k)*7)].join('|');
  if(n.now!==now||n.pic!==i.pic){n.now=now;n.pic=i.pic;n.shape=shape(i);n.replaceChildren(art(i,k))}
  if(wall.children[z+1]!==n){const here=document.activeElement===n;wall.insertBefore(n,wall.children[z+1]||null);if(here)n.focus({preventScroll:true})}n.setAttribute('aria-label',nameOf(i));n.setAttribute('aria-pressed',i===on);place(i)
 })
}
function size(){
 const w=area.clientWidth-20,h=area.clientHeight-12,tall=SIZES[state.size];if(w<50||h<50)return;wide=Math.round(Math.min(w,h/tall,620));high=Math.round(wide*tall);px=wide/UNIT;wall.style.width=wide+'px';wall.style.height=high+'px';
 const k=Math.min(2,devicePixelRatio||1),now=[state.back,wide,high,!!sea].join();if(floor.now!==now){floor.now=now;floor.width=wide*k;floor.height=high*k;ground(floor.getContext('2d'),floor.width,floor.height)}render()
}
const tell=t=>{says.textContent=t};
function pick(i){
 on=i;frame.hidden=!i;$('#tools27').hidden=!!i;$('#acts27').hidden=!i;if(i){const p=i.kind==='photo';$('#edit27').hidden=p;for(const b of ['swap27','frame27','note27'])$('#'+b).hidden=!p||!i.pic;$('#copy27').hidden=p&&!i.pic}
 for(const [k,n] of nodes)n.setAttribute('aria-pressed',k===i?.id);if(i)place(i);else closeSheets();guide()
}
function guide(){tell(on?on.kind==='photo'&&!on.pic?'Tap it to add a photo':'Drag to move, pinch or pull the corner to resize':own()?'Kept on this device. Nothing is uploaded.':'Tap a frame to add your photo')}
// Every finished change can be taken back.
function commit(){past.push(held);if(past.length>40)past.shift();future=[];held=copy(state);render();buttons();keep()}
const buttons=()=>{$('#undo27').disabled=!past.length;$('#redo27').disabled=!future.length};
function back(from,to){if(!from.length)return;to.push(held);held=from.pop();state=copy(held);closeSheets();pick(null);size();buttons();keep()}
$('#undo27').onclick=()=>back(past,future);$('#redo27').onclick=()=>back(future,past);

// ---- Laying out by hand: one finger moves, two fingers or the corner make larger and turn. Things settle in the middle and upright when they are nearly there.
const touch=new Map();let act=null,slid=false,was=null;
const middle=()=>{const r=wall.getBoundingClientRect();return [r.left+wide/2+on.x*px,r.top+high/2+on.y*px]},between=([a,b])=>({d:Math.hypot(b[0]-a[0],b[1]-a[1]),t:Math.atan2(b[1]-a[1],b[0]-a[0]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2});
const grow=(i,s)=>{const w=nodes.get(i.id).shape.w;i.s=limit(s,70/w,1700/w)},lean=(i,r)=>{const q=Math.PI/2,n=Math.round(r/q)*q;i.r=Math.abs(r-n)<.05?n:r};
function slide(i,x,y){
 const near=7/px,h=high/px/2;i.x=limit(x,-500,500);i.y=limit(y,-h,h);const a=Math.abs(i.x)<near,b=Math.abs(i.y)<near;if(a)i.x=0;if(b)i.y=0;
 down.hidden=!a;across.hidden=!b;const l=wall.offsetLeft,t=wall.offsetTop;Object.assign(down.style,{left:l+wide/2+'px',top:t+'px',height:high+'px'});Object.assign(across.style,{left:l+'px',top:t+high/2+'px',width:wide+'px'})
}
area.addEventListener('pointerdown',e=>{
 if(e.button)return;touch.set(e.pointerId,[e.clientX,e.clientY]);if(touch.size===1){slid=false;was=on}
 const i=state.items.find(i=>i.id===+e.target.closest('.bit27')?.dataset.id);
 if(touch.size===2&&on){const p=between([...touch.values()]);act={kind:'pinch',p,s:on.s,r:on.r,x:on.x,y:on.y};slid=true;return}
 if(touch.size>1)return;
 if(e.target.closest('.grip27')){const [x,y]=middle();act={kind:'turn',d:Math.hypot(e.clientX-x,e.clientY-y),t:Math.atan2(e.clientY-y,e.clientX-x),s:on.s,r:on.r};slid=true;area.setPointerCapture(e.pointerId);return}
 if(i!==on)closeSheets();pick(i||null);act=i?{kind:'move',px:e.clientX,py:e.clientY,x:i.x,y:i.y}:null
});
area.addEventListener('pointermove',e=>{
 if(!touch.has(e.pointerId)||!act||!on)return;touch.set(e.pointerId,[e.clientX,e.clientY]);
 if(act.kind==='move'){const x=e.clientX-act.px,y=e.clientY-act.py;if(!slid){if(Math.hypot(x,y)<5)return;slid=true;area.setPointerCapture(e.pointerId)}slide(on,act.x+x/px,act.y+y/px)}
 else if(act.kind==='turn'){const [x,y]=middle();grow(on,act.s*Math.hypot(e.clientX-x,e.clientY-y)/Math.max(12,act.d));lean(on,act.r+Math.atan2(e.clientY-y,e.clientX-x)-act.t)}
 else if(touch.size===2){const p=between([...touch.values()]);grow(on,act.s*p.d/Math.max(12,act.p.d));lean(on,act.r+p.t-act.p.t);slide(on,act.x+(p.x-act.p.x)/px,act.y+(p.y-act.p.y)/px)}
 place(on)
});
for(const kind of ['pointerup','pointercancel'])area.addEventListener(kind,e=>{touch.delete(e.pointerId);if(touch.size)return act&&(act.kind='rest');down.hidden=across.hidden=true;if(slid&&act&&on){on.r=Math.atan2(Math.sin(on.r),Math.cos(on.r));commit()}act=null});
// A tap on an empty frame asks for a photo, on a waiting note for words. Words that are selected already open with another tap.
const begin=i=>{if(i.kind==='photo'){if(!i.pic)ask(i)}else write(i)};
area.addEventListener('click',e=>{if(slid||e.detail===0)return;const i=state.items.find(i=>i.id===+e.target.closest('.bit27')?.dataset.id);if(i&&(i.hint||i.kind==='photo'&&!i.pic||i===was))begin(i)});
wall.addEventListener('focusin',e=>{const i=state.items.find(i=>i.id===+e.target.dataset.id);if(i&&i!==on&&!touch.size)pick(i)});
wall.addEventListener('keydown',e=>{
 const i=on,n=e.shiftKey?50:10,go={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,-n],ArrowDown:[0,n]}[e.key];if(!i||e.target.dataset.id!==''+i.id)return;
 if(go){i.x=limit(i.x+go[0],-500,500);i.y=limit(i.y+go[1],-high/px/2,high/px/2)}else if('+='.includes(e.key))grow(i,i.s*1.08);else if(e.key==='-')grow(i,i.s/1.08);else if(e.key==='['||e.key===']')i.r+=e.key==='['?-.052:.052;
 else if([' ','Enter'].includes(e.key)){e.preventDefault();return begin(i)}else if(['Delete','Backspace'].includes(e.key)){e.preventDefault();return remove()}else return;
 e.preventDefault();e.stopPropagation();commit()
});

// ---- Photos.
let into=null;const ask=i=>{into=i;files.multiple=!i;files.value='';files.click()};
const roomFor=n=>{const spots=[[-180,-420],[190,-300],[-150,60],[200,180],[-200,470],[180,560]];const [x,y]=spots[n%spots.length];return {x:x+(n*37%60)-30,y:y*(SIZES[state.size]/SIZES.phone)}};
async function add(list){
 const room=PHOTOS-state.items.filter(i=>i.pic).length+(into?.pic?1:0);let lost=0,last=null,n=state.items.length;tell('Opening…');
 for(const f of list.slice(0,Math.max(0,room)))try{const pic=await picture(f,LONG),a=limit(pic.height/pic.width,.6,1.5),free=into||state.items.find(i=>i.kind==='photo'&&!i.pic);if(free){free.pic=pic;last=free;into=null}else state.items.push(last=photo({...roomFor(n++),s:.9,r:(some(n)-.5)*.12,a,pic}))}catch{lost++}
 into=null;if(last)commit();pick(last);if(lost)notice(lost===1?'One picture could not be opened. Try a JPEG or PNG.':lost+' pictures could not be opened. Try JPEG or PNG.');else if(list.length>room)notice('The board holds '+PHOTOS+' photos.')
}
files.onchange=()=>{const list=[...files.files];if(list.length)add(list)};
$('#addPhoto27').onclick=()=>{closeSheets();ask(null)};$('#swap27').onclick=()=>ask(on);
$('#frame27').onclick=()=>{on.look=LOOKS[(LOOKS.indexOf(on.look)+1)%3];commit();tell({print:'White frame',plain:'No frame',round:'Round'}[on.look])};
// Files can be dropped on the board on a computer.
area.addEventListener('dragover',e=>e.preventDefault());area.addEventListener('drop',e=>{e.preventDefault();const list=[...e.dataTransfer.files].filter(f=>/^image\//.test(f.type));if(list.length)add(list)});

// ---- Words. The sheet stands at the top, where the keyboard of a phone leaves it in sight.
function write(i,caption=false){
 closeSheets();if(on!==i)pick(i);words.caption=caption;words.before=JSON.stringify([i.text,i.note,i.font,i.ink,i.paper]);$('label span',words).textContent=caption?'Caption':'Your words';$('.dress27').hidden=caption;text.maxLength=caption?60:160;text.value=caption?i.note:i.hint?'':i.text;text.placeholder=caption?'Our first trip':i.hint||!i.text?'Learn to swim':'';
 if(!caption){$('[name=font27][value='+i.font+']').checked=true;const c=$('[name=ink27][value="'+i.ink+'"]');if(c)c.checked=true;$('#paper27').checked=i.paper}words.hidden=false;text.focus({preventScroll:true})
}
function closeSheets(){
 look.hidden=true;$('#addBack27').setAttribute('aria-expanded',false);if(words.hidden)return;words.hidden=true;const i=state.items.find(i=>i===words.of)||on;if(!i)return;
 if(i.kind==='text'&&!i.hint&&!i.text.trim()){state.items=state.items.filter(x=>x!==i);if(on===i)pick(null);if(i.fresh){held=copy(state);return render()}return commit()}delete i.fresh;
 if(JSON.stringify([i.text,i.note,i.font,i.ink,i.paper])!==words.before)commit()
}
text.oninput=()=>{const i=on;if(!i)return;if(words.caption){i.note=text.value.trim();if(i.note)i.look='print'}else{i.text=text.value;if(text.value.trim())i.hint=false}render()};
words.onchange=e=>{const i=on;if(!i||e.target===text)return;if(e.target.name==='font27')i.font=e.target.value;if(e.target.name==='ink27')i.ink=e.target.value;if(e.target.id==='paper27')i.paper=e.target.checked;render()};
$('#done27').onclick=()=>{const i=on;closeSheets();if(i&&nodes.has(i.id))nodes.get(i.id).focus({preventScroll:true})};words.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();$('#done27').click()}};
$('#addText27').onclick=()=>{const i=say('',{y:-120+some(state.items.length)*240,s:.62,ink:dark(BACKS[state.back][1])?'#ffd27a':'#17184f',font:'hand',fresh:true});state.items.push(i);render();write(i)};
$('#edit27').onclick=()=>write(on);$('#note27').onclick=()=>write(on,true);
$('#front27').onclick=()=>{state.items=[...state.items.filter(i=>i!==on),on];commit();tell('In front now')};
$('#copy27').onclick=()=>{const i=bit({...on,id:++id,x:limit(on.x+60,-460,460),y:on.y+60});state.items.push(i);commit();pick(i)};
function remove(){if(!on)return;const n=state.items.indexOf(on);state.items=state.items.filter(i=>i!==on);pick(null);commit();tell('Removed. Undo brings it back.');nodes.get(state.items[Math.min(n,state.items.length-1)]?.id)?.focus({preventScroll:true})}
$('#off27').onclick=remove;

// ---- The board itself: its colour and its size. Words that would be lost on the new colour change theirs.
$('#addBack27').onclick=()=>{const open=look.hidden;closeSheets();look.hidden=!open;$('#addBack27').setAttribute('aria-expanded',open);if(open){$('[name=back27][value='+state.back+']').checked=true;$('[name=size27][value='+state.size+']').checked=true}};
look.onchange=e=>{
 if(e.target.name==='back27'){state.back=e.target.value;const night=dark(BACKS[state.back][1]);for(const i of state.items)if(i.kind==='text'&&!i.paper&&dark(i.ink)===night)i.ink=night?'#fff6e2':'#17184f'}
 else{const k=SIZES[e.target.value]/SIZES[state.size];state.size=e.target.value;for(const i of state.items)i.y*=k}
 size();commit()
};
$('#fresh27').onclick=()=>{state=starter();closeSheets();pick(null);size();commit();tell('A new board. Undo brings the old one back.')};

// ---- It stays on this device.
const shelf=()=>shelf.db??=new Promise((yes,no)=>{const r=indexedDB.open('soulx-board',1);r.onupgradeneeded=()=>r.result.createObjectStore('board');r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)}).catch(e=>{shelf.db=null;throw e});
const onShelf=async(kind,...what)=>{const db=await shelf();return new Promise((yes,no)=>{const t=db.transaction('board',kind==='get'?'readonly':'readwrite'),r=t.objectStore('board')[kind](...what);t.oncomplete=()=>yes(r.result);t.onerror=t.onabort=()=>no(t.error)})};
const raw=new WeakMap();let keeping=0,opened=null,ready=false;
function keep(){clearTimeout(keeping);keeping=setTimeout(async()=>{
 try{
  const items=[];for(const i of state.items){const o={...i};if(i.pic){if(!raw.has(i.pic))raw.set(i.pic,await (await blobOf(i.pic,'image/jpeg',.88)).arrayBuffer());o.pic=raw.get(i.pic)}items.push(o)}
  await onShelf('put',{v:2,size:state.size,back:state.back,items},'mine');storage.write('board',own());if(own())navigator.storage?.persist?.().catch(()=>{})
 }catch{if(!keep.told){keep.told=true;notice('This browser does not keep the board. Save it before you leave.')}}
},350)}
// A board made when it was pinned by itself (version 35) is laid out here with everything that was on it. Of a video its first picture is taken.
const still=async m=>{const v=document.createElement('video');v.muted=v.playsInline=true;v.preload='auto';const url=v.src=URL.createObjectURL(new Blob([m.clip],{type:m.type}));try{await new Promise((yes,no)=>{v.onseeked=yes;v.onerror=no;v.onloadeddata=()=>{v.currentTime=(m.from||0)+.05};setTimeout(no,8000)});return await picture(await blobOf(sheet(v.videoWidth,v.videoHeight,g=>g.drawImage(v,0,0)),'image/jpeg',.9),LONG)}finally{URL.revokeObjectURL(url)}};
async function fetchKept(){
 let old;try{old=await onShelf('get','mine')}catch{return}if(!old?.items?.length)return;
 if(old.v===2){const items=[];for(const i of old.items)try{id=Math.max(id,i.id);if(i.pic){const a=i.pic;i.pic=await picture(new Blob([a],{type:'image/jpeg'}),LONG);raw.set(i.pic,a)}items.push(i)}catch{}state={size:SIZES[old.size]?old.size:'phone',back:BACKS[old.back]?old.back:'lights',items};return}
 const spots=[[-240,-560],[240,-600],[-235,300],[235,330],[240,-270],[-235,660],[-245,-240],[240,670]],items=[];
 for(const m of old.items)try{const [x,y]=spots[items.length%8],r=(some(items.length+5)-.5)*.1;if(m.goal)items.push(say(m.note,{x,y,r,s:.5,paper:true,ink:['#ffd27a','#ffc6d3','#b9d1ff','#b5e3c9'][(m.tone||0)%4]}));else{const pic=m.clip?await still(m):await picture(new Blob([m.pic],{type:'image/jpeg'}),LONG);items.push(photo({x,y,r,s:.86,a:limit(pic.height/pic.width,.6,1.3),pic,note:m.note||''}))}}catch{}
 const title=old.word?old.word+'\n2027':(old.name?old.name+(/s$/i.test(old.name)?'’':'’s'):'My')+' 2027';state={size:'phone',back:'lights',items:[...items,say(title,{y:20,s:1.15,font:'title',ink:'#fff6e2'})]}
}

// ---- The finished board: a picture, or a PDF of one page that holds the same picture.
function pdfOf(jpeg,w,h){
 const parts=[],where=[];let size=0;const put=x=>{const b=typeof x==='string'?new TextEncoder().encode(x):x;parts.push(b);size+=b.length},object=(n,...body)=>{where[n]=size;put(n+' 0 obj\n');body.forEach(put);put('\nendobj\n')};
 const [W,H]=state.size==='page'?[595.28,841.89]:[540,960],paint='q '+W+' 0 0 '+H+' 0 0 cm /P Do Q';put('%PDF-1.4\n%');put(new Uint8Array([226,227,207,211,10]));object(1,'<</Type/Catalog/Pages 2 0 R>>');object(2,'<</Type/Pages/Count 1/Kids[4 0 R]>>');object(3,'<</Title(My 2027 vision board)>>');
 object(4,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+W+' '+H+']/Resources<</XObject<</P 5 0 R>>>>/Contents 6 0 R>>');object(5,'<</Type/XObject/Subtype/Image/Width '+w+'/Height '+h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+jpeg.length+'>>\nstream\n',jpeg,'\nendstream');object(6,'<</Length '+paint.length+'>>\nstream\n'+paint+'\nendstream');
 const start=size;put('xref\n0 7\n0000000000 65535 f \n'+where.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<</Size 7/Root 1 0 R/Info 3 0 R>>\nstartxref\n'+start+'\n%%EOF\n');return new File(parts,FILE+'.pdf',{type:'application/pdf'})
}
const inside=()=>/Instagram|FBAN|FBAV|FB_IAB/.test(navigator.userAgent);
$('#save27').onclick=async()=>{
 closeSheets();pick(null);if(!own()){notice('Add a photo or some words first.');return}
 // Both files are ready before they are asked for, because a phone opens its menu only straight after a tap.
 const button=$('#save27');button.setAttribute('aria-busy',true);let image,pdf;try{const c=finished(),blob=await blobOf(c,'image/jpeg',.93);image=new File([blob],FILE+'.jpg',{type:'image/jpeg'});pdf=pdfOf(new Uint8Array(await blob.arrayBuffer()),c.width,c.height);c.width=c.height=0}catch{}button.removeAttribute('aria-busy');
 if(!image)return notice('That did not work. Please try again.');const share=mayShare(image);
 if(inside()&&!share)return dialog('<h2>Open this page in your browser</h2><p>Instagram and Facebook cannot save files from here. Tap the three dots at the top, then “Open in browser”.</p>');
 const apple=/iP(hone|ad|od)/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1,url=URL.createObjectURL(image);
 dialog('<h2>Your board is ready</h2><img id="shown27" alt="Your vision board"><div class="two27"><button class="button" id="asImage27">Save as image</button><button class="button plain" id="asPdf27">Save as PDF</button></div>'+(share?'<button class="textBtn" id="send27">Share it</button>':''),'saved27');
 $('#shown27').src=url;$('#asImage27').onclick=()=>hand(image,apple);$('#asPdf27').onclick=()=>hand(pdf,apple&&mayShare(pdf));if(share)$('#send27').onclick=()=>hand(image,true);
 pop.addEventListener('close',()=>{setTimeout(()=>URL.revokeObjectURL(url),30000);button.focus({preventScroll:true})},{once:true})
};
new ResizeObserver(()=>{if(ready&&area.clientWidth)size()}).observe(area);document.addEventListener('deskleft',()=>{closeSheets();pick(null)});
export async function open(from){
 openDesk('recapDesk',from);opened??=Promise.all([fetchKept(),load('assets/newyear/recap/night.webp').then(i=>{sea=i},()=>{}),...Object.values(FONTS).map(f=>document.fonts.load(f[1],'My 2027').catch(()=>{}))]);await opened;ready=true;held=copy(state);size();pick(null);buttons()
}
