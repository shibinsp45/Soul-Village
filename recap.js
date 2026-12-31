// The vision board for 2027: the visitor's own photos with captions, and goals on paper notes, pinned to one board.
// It is kept as a picture the size of a phone, shared, or made into an upright film with one of the village's songs.
// The board stays on this device (IndexedDB), so that it can grow during the year. Nothing is uploaded.
import {picture,load,cover,fits,mayShare,hand,openDesk,blobOf} from './keep.js';
const W=1080,H=1920,FPS=30,MOST=8,A='assets/newyear/',FILE='My-2027-vision-board';
// Seconds to a beat and beats to a film. Every cut falls on a beat.
const SONGS=[['sky','A Sky Full of Stars',.48,44],['recap','2026 Recap',.5,40],['kochin','Vasco da Gama Kochin',.4,48],['fairy','Little Fairy',.57692,36],['city','Midnight City',.57198,32],['flower','Flower Aesthetic',.69364,22],['show','Village lights',.48,44]].map(([id,name,beat,beats])=>({id,name,beat,beats}));
const TONES=['#ffdb8f','#ffc9c0','#c3d8ff','#d2e8c6'],IDEAS=['See a new place','Get stronger','More time with family','Save every month'];
// The example that stands on the board until there is something of one's own.
const EXAMPLE=[['07','More evenings by the sea'],'Learn to swim',['02','Say yes to adventure'],['05','Make three wishes real'],'Call home every Sunday',['11','Slow down and look up']];
const desk=$('#recapDesk');
desk.innerHTML='<h2>Your 2027 vision board</h2><p>Pin photos and goals for the year ahead. Keep the board as your wallpaper, or share it.</p><div class="maker">'+
 '<div class="preview calLeaf reel"><canvas id="recapView" width="540" height="960" role="img" aria-label="Preview of your vision board"></canvas><button id="recapPlay" aria-label="Play it as a video"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8 5.2v13.6L19 12z"/><path class="halt" d="M7 7h10v10H7z"/></svg></button></div>'+
 '<div class="editor"><div class="ownPics"><label class="button plain" id="recapAddLabel"><input type="file" id="recapAdd" accept="image/*,video/*" multiple><span>Add photos or videos</span></label></div>'+
 '<form id="goalForm"><label>Write a goal<input id="boardGoal" maxlength="60" placeholder="Learn to swim" autocomplete="off" enterkeyhint="done"></label><button class="button plain">Add</button></form><div id="goalIdeas" role="group" aria-label="Goals to start with"></div>'+
 '<small id="recapCount" role="status"></small><ol id="recapPics" hidden></ol>'+
 '<label>Your name<input id="recapName" maxlength="24" autocomplete="given-name"></label><label>Your word for 2027<input id="recapWord" maxlength="16" placeholder="Brave, calm, healthy" autocomplete="off"></label>'+
 '<button class="button full" id="boardShare">Share my board</button><button class="textBtn" id="boardSave">Save it as a picture</button>'+
 '<div class="asFilm"><label>As a video, with a song<select id="recapSong"></select></label><button class="button plain full" id="recapMake">Make my video</button><progress id="recapBar" max="1" value="0" hidden aria-label="Making the video"></progress><p id="recapNote" role="status"></p></div>'+
 '<p class="small" id="boardStays"></p><button class="textBtn" id="boardClear" hidden>Clear the board</button></div></div>';
const screen=$('#recapView'),name=$('#recapName'),word=$('#recapWord'),song=$('#recapSong'),rows=$('#recapPics'),play=$('#recapPlay'),make=$('#recapMake'),note=$('#recapNote'),bar=$('#recapBar'),goal=$('#boardGoal'),share=$('#boardShare'),save=$('#boardSave'),clear=$('#boardClear');
// Each is a photo with its caption, a video (the player it stays in, and the second it begins at), or a goal on a note of its own colour.
const mine=[];let turn=0,playing=null,making=null,tones=0;
song.append(...SONGS.map(s=>new Option(s.name,s.id)));
const chosen=()=>SONGS.find(s=>s.id===song.value),possessive=n=>n?n+(/s$/i.test(n)?'’':'’s'):'My';

// ---- The parts of a picture that do not change are drawn once.
const sheet=(w,h,draw)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);draw(c.getContext('2d'));return c};
const hand27=s=>'400 '+s+'px "Caveat Brush",Yomogi,"Noto Sans Malayalam",sans-serif';
const some=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
// The largest size at which a text stands in its place in so many lines.
function lay(g,text,wide,high,most,size){
 for(let s=size;;s-=4){
  g.font=hand27(s);const broken=wide=>{const lines=[''];for(const w of text.split(/\s+/)){const l=lines.at(-1),t=l?l+' '+w:w;if(l&&g.measureText(t).width>wide)lines.push(w);else lines[lines.length-1]=t}return lines};let lines=broken(wide);
  if(s<=34||lines.length<=most&&lines.length*s*1.04<=high&&lines.every(l=>g.measureText(l).width<=wide)){
   // As few lines, but of nearly the same length: no single word is left over.
   for(let w=wide-20;w>wide*.4;w-=20){const l=broken(w);if(l.length>lines.length||l.some(x=>g.measureText(x).width>w))break;lines=l}return {size:s,lines}
  }
 }
}
const scenery=()=>scenery.all??=Promise.all([load(A+'recap/night.webp'),load(A+'lantern-sky.webp'),load(A+'logo.webp'),...['400 90px Waterfall','640 90px Fraunces','600 40px Urbanist','400 50px Yomogi','400 90px "Caveat Brush"'].map(f=>document.fonts.load(f).catch(()=>{}))]).then(l=>[...l.slice(0,3),felt(),things()]).catch(e=>{scenery.all=null;throw e});
const example=()=>example.all??=Promise.all(EXAMPLE.map(async(e,i)=>Array.isArray(e)?{pic:await load(A+'year/'+e[0]+'.webp'),note:e[1]}:{goal:true,note:e,tone:i>2?2:0})).catch(e=>{example.all=null;throw e});
// The board: midnight blue felt, larger than the picture, because the camera of the film comes close to its edges. A string of lights hangs over it.
const FELT=[-400,-500,1880,2920],wire=x=>{const u=((x+400)/470)%1;return 46+92*4*u*(1-u)},BULBS=Array.from({length:27},(_,i)=>-380+i*70);
const felt=()=>sheet(1410,2190,g=>{
 const k=1410/FELT[2];g.scale(k,k);g.translate(-FELT[0],-FELT[1]);const l=g.createRadialGradient(W/2,H*.44,100,W/2,H*.44,1500);l.addColorStop(0,'#2b3a90');l.addColorStop(.55,'#192263');l.addColorStop(1,'#0c1140');g.fillStyle=l;g.fillRect(...FELT);
 g.lineWidth=1.6;for(let i=0;i<9000;i++){const x=FELT[0]+some(i)*FELT[2],y=FELT[1]+some(i+.37)*FELT[3],a=some(i+.71)*6.283;g.strokeStyle=i%2?'rgba(158,178,255,.075)':'rgba(3,6,36,.17)';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*15,y+Math.sin(a)*15);g.stroke()}
 g.strokeStyle='#070b2c';g.lineWidth=5;g.beginPath();for(let x=-400;x<=1480;x+=6)g.lineTo(x,wire(x));g.stroke();g.fillStyle='#ffe3a6';for(const x of BULBS){g.beginPath();g.ellipse(x,wire(x)+15,8,12,0,0,7);g.fill()}
});
const things=()=>({
 glow:sheet(120,120,g=>{const l=g.createRadialGradient(60,60,2,60,60,60);l.addColorStop(0,'rgba(255,214,130,.85)');l.addColorStop(.25,'rgba(255,190,90,.35)');l.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=l;g.fillRect(0,0,120,120)}),
 tape:sheet(270,96,g=>{g.shadowColor='rgba(2,4,24,.35)';g.shadowBlur=9;g.shadowOffsetY=4;g.fillStyle='rgba(255,212,120,.93)';g.beginPath();g.moveTo(14,14);g.lineTo(256,12);for(let i=0;i<7;i++)g.lineTo(i%2?257:249,12+i*11.5);g.lineTo(14,82);for(let i=6;i>=0;i--)g.lineTo(i%2?13:21,14+i*11.3);g.fill();g.shadowColor='transparent';g.fillStyle='rgba(255,255,255,.2)';g.fillRect(24,24,222,9);g.fillRect(24,58,222,7)}),
 pin:sheet(130,150,g=>{g.fillStyle='rgba(2,4,24,.42)';g.beginPath();g.ellipse(76,96,38,24,.5,0,7);g.fill();const l=g.createRadialGradient(50,44,4,60,58,42);l.addColorStop(0,'#fff3cd');l.addColorStop(.3,'#ffcf66');l.addColorStop(1,'#b87716');g.fillStyle=l;g.beginPath();g.arc(60,58,39,0,7);g.fill()})
});
// One sheet of paper: a white print with room for its caption, or a note with a goal in handwriting.
function print(shot){
 const paper=(w,h,colour,draw)=>sheet(w+120,h+120,g=>{g.shadowColor='rgba(2,4,24,.6)';g.shadowBlur=40;g.shadowOffsetY=20;g.fillStyle=colour;g.fillRect(60,60,w,h);g.shadowColor='transparent';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1a2058';draw(g)});
 if(shot.goal){
  const w=860,h=640;let t;const lines=l=>l.lines.map((s,j)=>[s,60+h/2+24+(j-(l.lines.length-1)/2)*l.size*1.04]);
  const under=paper(w,h,TONES[shot.tone%4],g=>{t=lay(g,shot.note,w-110,h-150,4,158);const l=g.createLinearGradient(0,60,0,60+h);l.addColorStop(0,'rgba(255,255,255,.3)');l.addColorStop(.3,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(120,70,20,.1)');g.fillStyle=l;g.fillRect(60,60,w,h)});
  return {...shot,w,h,paper:under,size:t.size,ink:lines(t)}
 }
 const pw=shot.pic.naturalWidth||shot.pic.width,ph=shot.pic.naturalHeight||shot.pic.height,r=clamp(pw/ph,.72,1.4),iw=r<1?800:900,ih=iw/r,w=iw+72;let t={size:0,lines:[]};
 if(shot.note)sheet(8,8,g=>{t=lay(g,shot.note,iw-20,230,2,r<1?96:104)});
 const foot=t.lines.length?t.lines.length*t.size*1.02+54:44,h=ih+36+foot;
 return {...shot,iw,ih,w,h,paper:paper(w,h,'#fffaf0',g=>{g.font=hand27(t.size);t.lines.forEach((s,j)=>g.fillText(s,60+w/2,60+36+ih+foot/2+4+(j-(t.lines.length-1)/2)*t.size*1.02))})}
}
// Where everything hangs: above and below the name of the board. Of all the ways to set papers side by side and on top of each other, the one that fills its place best without making any of them small.
function hang(prints){
 const n=prints.length,one=n===1,small=n>6,mid=one?372:940,half=small?138:148,WIDE=1010,put=[];
 const trees=list=>list.length<2?[{a:list[0].w/list[0].h,list}]:list.slice(1).flatMap((_,i)=>trees(list.slice(0,i+1)).flatMap(p=>trees(list.slice(i+1)).flatMap(q=>[{a:p.a+q.a,beside:true,p,q},{a:1/(1/p.a+1/q.a),p,q}])));
 const cells=(t,x,y,w,h)=>t.list?[{x,y,w,h}]:t.beside?[...cells(t.p,x,y,w*t.p.a/t.a,h),...cells(t.q,x+w*t.p.a/t.a,y,w*t.q.a/t.a,h)]:[...cells(t.p,x,y,w,h*t.a/t.p.a),...cells(t.q,x,y+h*t.a/t.p.a,w,h*t.a/t.q.a)];
 const area=(list,y,high)=>{
  let best;for(const t of trees(list)){const w=Math.min(WIDE,high*t.a),c=cells(t,(W-w)/2,y+(high-w/t.a)/2,w,w/t.a),each=c.map(e=>e.w*e.h),score=Math.min(...each)*list.length+each.reduce((a,b)=>a+b,0);if(!best||score>best.score)best={score,c}}
  best.c.forEach((e,i)=>{const p=list[i],j=put.length;put.push({x:e.x+e.w/2,y:e.y+e.h/2,k:e.w/p.w*.955,r:(j%2?1:-1)*(.01+some(j+5)*.018)})})
 };
 if(one)area(prints,mid+180,1190);else{const up=Math.ceil(n/2),over=half+44;area(prints.slice(0,up),158,mid-over-158);area(prints.slice(up),mid+half,1788-mid-half)}
 return {put,mid,small}
}
// Everything a board and its film need, ready before the first picture.
async function film(){
 const s=chosen(),[night,lantern,logo,board,extra]=await scenery(),items=(mine.length?mine:await example()).map(m=>m.print?.note===m.note?m.print:m.print=print(m)),n=items.length,{put,mid,small}=hang(items);
 // Fewer than four are each visited twice, the second time from nearer.
 const shots=(n<4?[...items,...items]:items).map((p,i)=>({clip:p.clip,from:p.from,i:i%n,again:n<4&&i>=n?n:0}));
 const first=2*Math.round(2.7/s.beat/2),last=2*Math.round((n<4?6.2:5.4)/s.beat/2),lead=s.beats>30?2:1,middle=s.beats-first-last-lead,cuts=shots.map((_,i)=>first+lead+Math.round(i*middle/shots.length));
 return {s,night,lantern,logo,board,...extra,items,put,mid,small,shots,cuts,first,last:s.beats-last,seconds:s.beats*s.beat,name:name.value.trim(),word:word.value.trim()}
}

// ---- The videos in it. They play without their sound, under the song, for as long as their paper is on top.
const lasting=v=>Number.isFinite(v.duration)?v.duration:4,clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const once=(thing,kind,most)=>new Promise((yes,no)=>{const t=setTimeout(no,most);thing.addEventListener(kind,()=>{clearTimeout(t);yes()},{once:true});thing.addEventListener('error',()=>{clearTimeout(t);no()},{once:true})});
const seek=(v,to)=>{if(Math.abs(v.currentTime-to)<.012&&!v.seeking&&v.readyState>1)return;const there=once(v,'seeked',1500).catch(()=>{});v.currentTime=to;return there};
const frameOf=v=>{const k=Math.min(1,1400/Math.max(v.videoWidth,v.videoHeight));return sheet(v.videoWidth*k,v.videoHeight*k,g=>g.drawImage(v,0,0,g.canvas.width,g.canvas.height))};
async function clip(file){
 const v=document.createElement('video');v.muted=v.playsInline=v.loop=v.disablePictureInPicture=true;v.preload='auto';v.tabIndex=-1;v.setAttribute('aria-hidden',true);v.src=URL.createObjectURL(file);
 try{await once(v,'loadedmetadata',9000);if(!v.videoWidth)throw 0;await seek(v,.02);return {clip:v,from:0,pic:frameOf(v),note:''}}catch(e){URL.revokeObjectURL(v.src);throw e}
}
// The video that is on at second `t`, and where in itself it is. One that comes a second time goes on where it stopped; one that is over begins again.
function showing(f,t){
 const b=t/f.s.beat;if(b<f.first||b>=f.last)return null;let n=0;while(n+1<f.cuts.length&&b>=f.cuts[n+1])n++;const p=f.shots[n];if(!p.clip)return null;
 const before=p.again?f.cuts[n-p.again+1]-f.cuts[n-p.again]:0;return {n,clip:p.clip,at:(p.from+(b-f.cuts[n]+before)*f.s.beat)%Math.max(.2,lasting(p.clip)-.05)}
}
const exact=(f,t)=>{const on=showing(f,t);if(on){on.clip.pause();return seek(on.clip,on.at)}};
function along(f,t){const on=showing(f,t);if(f.on===on?.n)return;f.on=on?.n;for(const {clip} of f.shots)if(clip&&clip!==on?.clip)clip.pause();if(on){on.clip.currentTime=on.at;on.clip.play().catch(()=>{})}}
const quiet=()=>{for(const m of mine)m.clip?.pause()};

// ---- One picture of the film, at second `t`. The same for the preview and for the film itself.
const out=u=>1-(1-clamp(u))**3,back=u=>{u=clamp(u)-1;return 1+2.2*u**3+1.2*u*u},ease=u=>{u=clamp(u);return u<.5?4*u**3:1-(2-2*u)**3/2};
const serif=s=>'640 '+s+'px Fraunces,Georgia,serif',script=s=>'400 '+s+'px Waterfall,cursive',plain=s=>'600 '+s+'px Urbanist,"Noto Sans Malayalam",sans-serif';
function words(g,text,y,font,size,colour,wide=900,shade=26){g.font=font(fits(g,text,font,size,wide));g.fillStyle=colour;g.textAlign='center';g.textBaseline='alphabetic';g.shadowColor='rgba(3,6,34,.75)';g.shadowBlur=shade;g.fillText(text,W/2,y);g.shadowBlur=0}
function lanterns(g,f,t,many,level=1){for(let i=0;i<many;i++){const z=.35+some(i)*.65,x=(i*.7548777+.08)%1*W+Math.sin(t*.6+i)*22,y=H*1.05-(((i*.5698403+.1)%1*H*1.15+t*(60+90*z))%(H*1.15)),s=150*z;g.globalAlpha=level*(.35+.6*z);g.drawImage(f.lantern,x-s/2,y-s*.66,s,s*1.33)}g.globalAlpha=1}
function burst(g,x,y,age,r,colour,seed){
 if(age<0||age>2.2)return;const spread=1-Math.exp(-age*2.9),then=1-Math.exp(-Math.max(0,age-.13)*2.9),fall=a=>r*.13*a*a,fade=(1-age/2.2)**.9;g.lineCap='round';g.lineWidth=5*(1-age*.35);
 for(let i=0;i<72;i++){const a=i/72*6.283+some(seed+i)*.12,q=Math.sqrt(.12+.88*some(seed*3+i));g.strokeStyle='rgba('+(age<.12?'255,250,235':i%3?colour:'255,241,205')+','+fade*(age>1.1?.55+.45*Math.sin(age*34+i):1)+')';g.beginPath();g.moveTo(x+Math.cos(a)*r*q*then,y+Math.sin(a)*r*q*then+fall(Math.max(0,age-.13)));g.lineTo(x+Math.cos(a)*r*q*spread,y+Math.sin(a)*r*q*spread+fall(age));g.stroke()}
}
const WIDE27={x:W/2,y:H*.47,z:1};
// The board through the camera. `ages`: how many beats ago each paper was pinned, `word`: how far the word of the year has come.
function wall(g,f,cam,ages,t,word=0,b=0){
 g.save();g.translate(W/2,H*.47);g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);g.imageSmoothingQuality='high';g.drawImage(f.board,...FELT);
 g.globalCompositeOperation='lighter';BULBS.forEach((x,i)=>{g.globalAlpha=.62+.38*Math.sin(t*2.1+i*2.4);g.drawImage(f.glow,x-60,wire(x)-45)});g.globalAlpha=1;g.globalCompositeOperation='source-over';
 // The name of the board: the year, and at the end the visitor's word for it.
 const m=f.mid,own=f.word,line=(text,a)=>{if(a>0){g.globalAlpha=a;words(g,possessive(f.name)+text,m-(f.small?72:84),script,f.small?104:118,'#ffd27a',900,14);g.globalAlpha=1}},big=(text,a,k)=>{if(a<=0)return;g.save();g.globalAlpha=a;g.translate(W/2,m+(f.small?78:88));g.scale(k,k);g.translate(-W/2,0);words(g,text,0,serif,f.small?176:204,own&&text===own?'#ffd27a':'#fff8e8',900,18);g.restore()};
 line(' vision board',own?1-clamp(word*2):1);if(own){line(' 2027',clamp(word*2.4-.4));big('2027',1-clamp(word*2),1);big(own,clamp(word*2.4),1.25-.25*back(word))}else big('2027',1,1);
 const wide=W/cam.z/2+80,high=H/cam.z/2+160;
 f.items.forEach((p,i)=>{
  const age=ages[i],o=f.put[i];if(!(age>0))return;if(Math.abs(o.x-cam.x)>wide+p.w*o.k/2||Math.abs(o.y-cam.y)>high+p.h*o.k/2)return;
  const l=back(age/1.05),k=o.k*(1+.42*(1-l));g.save();g.globalAlpha=clamp(age*3.2);g.translate(o.x,o.y);g.rotate(o.r+(1-l)*(i%2?.13:-.13));g.scale(k,k);g.drawImage(p.paper,-p.w/2-60,-p.h/2-60);
  if(p.goal){g.font=hand27(p.size);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1a2058';p.ink.forEach(([text,y],j)=>{const u=clamp((age-.55)*1.5-j*.85);if(u<=0)return;const w=g.measureText(text).width+24;g.save();if(u<1){g.beginPath();g.rect(-w/2,y-p.h/2-60-p.size,w*u,p.size*2);g.clip()}g.fillText(text,0,y-60-p.h/2);g.restore()});g.drawImage(f.pin,-60,-p.h/2-28)}
  else{cover(g,p.clip?.readyState>1?p.clip:p.pic,-p.iw/2,-p.h/2+36,p.iw,p.ih,.5,.42,1.01);g.save();g.translate(i%3===1?-p.w*.3:i%3===2?p.w*.28:0,-p.h/2);g.rotate(i%2?.06:-.05);g.drawImage(f.tape,-135,-48);g.restore()}
  g.restore()
 });
 g.drawImage(f.logo,W/2-46,H*.948,92,92*f.logo.naturalHeight/f.logo.naturalWidth);g.restore()
}
// The finished board, as it is kept and shared.
const whole=(g,f)=>wall(g,f,WIDE27,f.items.map(()=>99),.6,1);
// Where the camera stands at each stop: near enough that one paper fills the picture.
function stop27(f,n){const {i,again}=f.shots[n],p=f.items[i],o=f.put[i],z=Math.min(930/(p.w*o.k),1240/(p.h*o.k))*(again?1.22:1);return {x:o.x+(again?(n%2?1:-1)*p.w*o.k*.06:0),y:o.y-(again?p.h*o.k*.05:0),z}}
function move27(a,b,u){const v=ease(u),z=Math.exp(Math.log(a.z)+(Math.log(b.z)-Math.log(a.z))*v)*(1-.3*Math.sin(Math.PI*v)*(a.z>1.05&&b.z>1.05));return {x:a.x+(b.x-a.x)*v,y:a.y+(b.y-a.y)*v,z}}
function paint(g,f,t){
 if(f.paint)return f.paint(g,f,t);
 const {s}=f,b=t/s.beat,pulse=Math.exp(-(b%1)*5.5);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(b<f.first){
  // The opening: the beach at night, the name and the year.
  const u=b/f.first,zoom=1.12-.1*u;cover(g,f.night,0,0,W,H,.5,.5,zoom);const l=g.createLinearGradient(0,0,0,H);l.addColorStop(0,'rgba(5,9,44,.55)');l.addColorStop(1,'rgba(5,9,44,.25)');g.fillStyle=l;g.fillRect(0,0,W,H);lanterns(g,f,t,16);
  const up=1-out(b/1.6);g.globalAlpha=clamp(b/.5+(t<.01?1:0));words(g,possessive(f.name),720-up*30,script,250,'#ffd27a',920);words(g,'2027',1060+up*50,serif,390*(1+.02*pulse),'#fff8e8',960);g.globalAlpha=clamp((b-1)*1.5+(t<.01?1:0));words(g,'vision board',1190,plain,84,'#fff3d4');g.globalAlpha=1
 }
 if(b>=f.first-1){
  // The board: the camera goes from paper to paper, and each is pinned on its beat. At the end it steps back and shows all of them, and the word for the year.
  const e=b-f.last,ages=f.items.map((_,i)=>b-f.cuts[i]);let n=-1;while(n+1<f.cuts.length&&b>=f.cuts[n+1]-.9)n++;
  let cam=WIDE27;if(n>=0){const from=n?stop27(f,n-1):WIDE27,to=stop27(f,n);cam=move27(from,to,(b-f.cuts[n]+.9)/1.5);const q=clamp((b-f.cuts[n]-.6)/((f.cuts[n+1]??f.last)-f.cuts[n]));cam.z*=1+.045*q}if(e>-.4)cam=move27({...cam,z:cam.z},WIDE27,(e+.4)/3);
  g.save();g.globalAlpha=1;const fade=clamp(b-f.first+1);
  if(fade<1){const c=paint.over??=sheet(W/2,H/2,()=>{}),k=c.getContext('2d');k.setTransform(.5,0,0,.5,0,0);wall(k,f,cam,ages,t,0);g.globalAlpha=fade;g.drawImage(c,0,0,W,H)}else wall(g,f,cam,ages,t,f.word?clamp((e-3)/1.4):0);
  g.restore();
  if(e>2.8){g.save();g.globalCompositeOperation='lighter';[[2.9,.16,-.03,250,'255,196,96'],[3.3,.85,.02,270,'255,150,140'],[4.6,.5,-.1,300,'150,190,255'],[6,.2,.05,230,'255,226,150']].forEach(([at,x,y,r,c],i)=>burst(g,x*W,f.mid+y*H,(e-at)*s.beat,r,c,i+3));g.restore()}
 }
}

// ---- The preview: the finished board until it is played.
async function poster(at=null){
 stop();const ask=++turn;try{const f=await film();if(at!==null&&ask===turn)await exact(f,at);if(ask!==turn)return;const g=screen.getContext('2d');g.setTransform(screen.width/W,0,0,screen.height/H,0,0);if(at===null)whole(g,f);else paint(g,f,at);screen.dataset.ready=1}catch{if(ask===turn)notice('The board is still on its way. Check your connection.')}
}
let room;const sounds={},voice=()=>room??=new (window.AudioContext||window.webkitAudioContext)();
const bytes=id=>sounds[id]??=fetch(A+'recap/'+id+'.aac').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(e=>{delete sounds[id];throw e}),tune=async id=>voice().decodeAudioData((await bytes(id)).slice(0));
let waits=false;
function hold(on){if(on){if(!track.paused){waits=true;track.pause()}}else if(waits){waits=false;if(musicWanted&&track.paused)playMusic()}}
function stop(){if(!playing)return;const p=playing;playing=null;cancelAnimationFrame(p.frame);try{p.source?.stop()}catch{}quiet();play.setAttribute('aria-label','Play it as a video');play.classList.remove('on');hold(false)}
play.onclick=async()=>{
 if(playing){stop();return poster()}
 const p=playing={};play.classList.add('on');play.setAttribute('aria-label','Stop the video');voice().resume().catch(()=>{});hold(true);turn++;
 let f,sound=null;try{f=await film();sound=await tune(f.s.id).catch(()=>null)}catch{stop();return notice('The film is still on its way. Check your connection.')}
 if(playing!==p)return;const g=screen.getContext('2d'),began=voice().currentTime+.06;g.setTransform(screen.width/W,0,0,screen.height/H,0,0);
 if(sound){p.source=voice().createBufferSource();p.source.buffer=sound;p.source.connect(voice().destination);p.source.start(began)}
 const from=performance.now()+60,step=()=>{if(playing!==p)return;const t=sound&&voice().state==='running'?voice().currentTime-began:(performance.now()-from)/1000;if(t>=f.seconds){stop();return poster()}along(f,Math.max(0,t));paint(g,f,Math.max(0,t));p.frame=requestAnimationFrame(step)};step()
};
let typing=0;for(const f of [name,word])f.oninput=()=>{clearTimeout(typing);typing=setTimeout(()=>{poster();keep()},180)};
song.onchange=()=>{const was=!!playing;stop();if(was)play.click();keep()};

// ---- The photos, videos and goals: added, given a caption, moved to the front, taken out.
const kindOf=m=>m.goal?'goal ':m.clip?'video ':'photo ';
function list(){
 rows.replaceChildren(...mine.map((m,i)=>{
  const li=document.createElement('li'),kind=kindOf(m),pic=m.goal?document.createElement('i'):m.clip||sheet(96,120,g=>cover(g,m.pic,0,0,96,120,.5,.4)),note=document.createElement('input'),up=document.createElement('button'),off=document.createElement('button');pic.setAttribute('aria-hidden',true);if(m.goal)pic.style.background=TONES[m.tone%4];
  note.maxLength=m.goal?60:40;note.placeholder=m.goal?'Your goal':'Add a caption';note.value=m.note;note.setAttribute('aria-label',(m.goal?'Text of ':'Caption for ')+kind+(i+1));note.oninput=()=>{m.note=note.value.trim();clearTimeout(typing);typing=setTimeout(()=>{at(i);keep()},250)};note.onblur=()=>{clearTimeout(typing);if(m.goal&&!m.note)return off.click();if(!playing&&!making)poster();keep()};
  up.type=off.type='button';up.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>';up.setAttribute('aria-label','Move '+kind+(i+1)+' up');up.disabled=!i;up.onclick=()=>{[mine[i-1],mine[i]]=[mine[i],mine[i-1]];list();rows.children[i-1].querySelectorAll('button')[i-1?0:1].focus();poster();keep()};
  off.textContent='×';off.setAttribute('aria-label','Take out '+kind+(i+1));off.onclick=()=>{const k=mine.indexOf(m);if(k<0)return;note.onblur=null;mine.splice(k,1);drop(m);list();poster();keep();(rows.children[Math.min(k,mine.length-1)]?.querySelector('input')||goal).focus({preventScroll:true})};li.append(pic,note,up,off);
  // Which part of a longer video: the second it begins at.
  if(m.clip&&lasting(m.clip)>=2){const part=document.createElement('label'),says=document.createElement('span'),bar=document.createElement('input'),tell=()=>{says.textContent='Begins at '+clock(m.from);bar.setAttribute('aria-valuetext',m.from+(m.from===1?' second':' seconds'))};bar.type='range';bar.min=0;bar.max=Math.floor(lasting(m.clip)-1);bar.step=1;bar.value=m.from;bar.setAttribute('aria-label','Where video '+(i+1)+' begins');tell();bar.oninput=()=>{m.from=+bar.value;m.print=null;tell();clearTimeout(typing);typing=setTimeout(async()=>{if(playing||making)return;await seek(m.clip,m.from+.02);m.pic=frameOf(m.clip);m.print=null;poster();keep()},160)};part.append(says,bar);li.append(part)}
  return li
 }));
 const n=mine.length,full=n>=MOST;rows.hidden=!n;$('#recapAddLabel span').textContent='Add photos or videos';$('#recapAddLabel').hidden=$('#goalForm').hidden=full;$('#recapCount').textContent=full?'The board is full: '+MOST+' of '+MOST+'.':n?n+' of '+MOST+' on the board.':'This board is an example. Add your own, up to '+MOST+'.';
 const free=IDEAS.filter(t=>!mine.some(m=>m.goal&&m.note===t));$('#goalIdeas').hidden=full||!free.length;$('#goalIdeas').replaceChildren(...free.map(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label','Add the goal: '+t);b.onclick=()=>{aim(t);($('#goalIdeas button')||goal).focus({preventScroll:true})};return b}));
 clear.hidden=!n
}
const drop=m=>{if(m.clip){m.clip.pause();URL.revokeObjectURL(m.clip.src);m.clip.removeAttribute('src')}};
function aim(text){if(mine.length>=MOST)return;mine.push({goal:true,note:text,tone:tones++});list();poster();keep()}
$('#goalForm').onsubmit=e=>{e.preventDefault();const t=goal.value.trim().replace(/\s+/g,' ');if(!t)return goal.focus();goal.value='';aim(t);goal.focus({preventScroll:true})};
const at=async i=>{try{const f=await film(),n=f.shots.findIndex(s=>s.i===i);poster((f.cuts[n]+Math.min(1.9,(f.cuts[n+1]??f.last)-f.cuts[n]-1))*f.s.beat)}catch{poster()}};
$('#recapAdd').onchange=async e=>{const files=[...e.target.files],free=MOST-mine.length;e.target.value='';const says=$('#recapAddLabel span'),got=[];let lost=0;says.textContent='Opening…';
 for(const file of files.slice(0,free))try{got.push(/^video\//.test(file.type)||/\.(mp4|mov|m4v|webm)$/i.test(file.name)?{...await clip(file),file}:{pic:await picture(file,1400),note:''})}catch{lost++}
 mine.push(...got);list();if(got.length){poster();keep()}
 if(files.length>free)notice(MOST+' are the most. The first '+free+' are in.');else if(lost)notice((lost===1?'One of them':lost+' of them')+' could not be opened. Try a JPEG, a PNG or an MP4.')};

// ---- The board stays on this device, and nowhere else. A long video is too much for that: its picture is kept.
const LONG=6e7,shelf=()=>shelf.db??=new Promise((yes,no)=>{const r=indexedDB.open('soulx-board',1);r.onupgradeneeded=()=>r.result.createObjectStore('board');r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)}).catch(e=>{shelf.db=null;throw e});
const onShelf=async(kind,what)=>{const db=await shelf();return new Promise((yes,no)=>{const t=db.transaction('board',kind==='get'?'readonly':'readwrite'),r=t.objectStore('board')[kind](...what);t.oncomplete=()=>yes(r.result);t.onerror=t.onabort=()=>no(t.error)})};
let stays=true,keeping=0,opened=false;
const tellStays=()=>{$('#boardStays').textContent=stays?'The board stays in this browser, so you can come back and add to it. Save the picture too: some phones clear a page that is not opened for a week. Nothing is uploaded.':'This browser does not keep the board. Save it as a picture. Nothing is uploaded.'};
function keep(){clearTimeout(keeping);keeping=setTimeout(async()=>{
 try{
  const items=await Promise.all(mine.map(async m=>{if(m.goal)return {goal:true,note:m.note,tone:m.tone};if(m.file&&m.file.size<LONG)return {clip:m.raw??=await m.file.arrayBuffer(),type:m.file.type,note:m.note,from:m.from};if(m.clip)m.raw=null;m.raw??=await (await blobOf(m.pic,'image/jpeg',.86)).arrayBuffer();return {pic:m.raw,note:m.note}}));
  if(items.length||name.value||word.value)await onShelf('put',[{items,name:name.value,word:word.value,song:song.value},'mine']);else await onShelf('delete',['mine']);stays=true;storage.write('board',!!items.length);if(items.length)navigator.storage?.persist?.().catch(()=>{})
 }catch{stays=false}tellStays()
},300)}
async function fetchKept(){
 if(opened)return;opened=true;let was;try{was=await onShelf('get',['mine'])}catch{stays=false}
 if(!was)return;name.value=was.name||'';word.value=was.word||'';if(SONGS.some(s=>s.id===was.song)){song.value=was.song;song.dataset.set=1}
 for(const m of was.items)try{
  if(m.goal)mine.push({goal:true,note:m.note,tone:m.tone});
  else if(m.clip){const file=new File([m.clip],'video',{type:m.type}),c=await clip(file);if(m.from){await seek(c.clip,m.from+.02);c.pic=frameOf(c.clip)}mine.push({...c,file,raw:m.clip,note:m.note,from:m.from||0})}
  else mine.push({pic:await picture(new Blob([m.pic],{type:'image/jpeg'}),1400),raw:m.pic,note:m.note})
 }catch{}
 tones=mine.filter(m=>m.goal).length
}
// Two taps, because there is no way back.
let sure=0;clear.onclick=()=>{if(!sure){clear.textContent='Tap again to clear it';sure=setTimeout(()=>{sure=0;clear.textContent='Clear the board'},3500);return}clearTimeout(sure);sure=0;clear.textContent='Clear the board';mine.splice(0).forEach(drop);word.value='';tones=0;list();poster();keep();goal.focus({preventScroll:true})};

// ---- The board as a picture the size of a phone.
const inside=()=>/Instagram|FBAN|FBAV|FB_IAB/.test(navigator.userAgent),elsewhere=what=>dialog('<h2>Open this page in your browser</h2><p>Instagram and Facebook cannot save '+what+' from here. Tap the three dots at the top, then “Open in browser”.</p><button class="button" id="copyPage">Copy the address</button>');
async function portrait(){const f=await film();for(const {clip,from} of mine)if(clip)await seek(clip,from+.02);return new File([await blobOf(sheet(W,H,g=>whole(g,f)),'image/jpeg',.93)],FILE+'.jpg',{type:'image/jpeg'})}
const canShare=mayShare(new File(['x'],'x.jpg',{type:'image/jpeg'}));if(!canShare){share.textContent='Save my board';save.hidden=true}
const give=async(button,out)=>{if(!mine.length){notice('Add a photo or a goal first.');return goal.focus()}if(inside()&&!(out&&canShare))return elsewhere('a picture');stop();button.setAttribute('aria-busy',true);try{await hand(await portrait(),out)}catch{notice('That did not work. Please try again.')}button.removeAttribute('aria-busy')};
share.onclick=()=>give(share,canShare);save.onclick=()=>give(save,false);

// ---- The film as a file. Where the browser can write one picture after another it does, quicker than the film lasts; elsewhere it films the preview.
const AVC=['avc1.640028','avc1.4d0028','avc1.42e028','avc1.42e01f'];
async function writer(){
 if(!window.VideoEncoder||!window.VideoFrame)return null;
 for(const [w,h] of [[W,H],[720,1280]])for(const codec of AVC){const c={codec,width:w,height:h,bitrate:w===W?8e6:4.5e6,framerate:FPS,avc:{format:'avc'}};try{if((await VideoEncoder.isConfigSupported(c)).supported)return c}catch{}}
 return null
}
async function write(f,c,job){
 const {Muxer,ArrayBufferTarget}=await import('./mp4.js'),target=new ArrayBufferTarget(),mux=new Muxer({target,video:{codec:'avc',width:c.width,height:c.height,frameRate:FPS},audio:{codec:'aac',numberOfChannels:2,sampleRate:44100},fastStart:'in-memory',firstTimestampBehavior:'offset'});
 let fault=null;const enc=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:e=>{fault=e}});enc.configure(c);
 const canvas=sheet(c.width,c.height,g=>g.setTransform(c.width/W,0,0,c.height/H,0,0)),g=canvas.getContext('2d'),many=Math.round(f.seconds*FPS);
 try{
  for(let i=0;i<many;i++){
   if(job.stopped)return null;if(fault)throw fault;await exact(f,i/FPS);paint(g,f,i/FPS);const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(frame,{keyFrame:i%60===0});frame.close();
   if(i%5===0){job.tell(i/many);await rest(0)}while(enc.encodeQueueSize>5&&!fault&&!job.stopped)await rest(4)
  }
  await enc.flush();if(fault)throw fault
 }finally{if(enc.state!=='closed')enc.close();canvas.width=canvas.height=0}
 // The song is in the frames of its own already; each goes into the film as it is.
 const a=new Uint8Array(await bytes(f.s.id)),step=1024e6/44100;for(let p=0,n=0;p+7<a.length;n++){const size=(a[p+3]&3)<<11|a[p+4]<<3|a[p+5]>>5,skip=a[p+1]&1?7:9;if(a[p]!==255||size<=skip||n*step/1e6>f.seconds)break;mux.addAudioChunkRaw(a.slice(p+skip,p+size),'key',Math.round(n*step),Math.round(step),n?undefined:{decoderConfig:{codec:'mp4a.40.2',numberOfChannels:2,sampleRate:44100,description:new Uint8Array([18,16])}});p+=size}
 mux.finalize();return new File([target.buffer],(f.title||FILE)+'.mp4',{type:'video/mp4'})
}
async function record(f,job){
 const type=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported?.(t)),canvas=sheet(720,1280,g=>g.setTransform(720/W,0,0,1280/H,0,0));if(!type||!canvas.captureStream)return undefined;
 const g=canvas.getContext('2d'),sound=await tune(f.s.id),into=voice().createMediaStreamDestination(),source=voice().createBufferSource();await voice().resume();source.buffer=sound;source.connect(into);paint(g,f,0);
 const parts=[],rec=new MediaRecorder(new MediaStream([...canvas.captureStream(FPS).getVideoTracks(),...into.stream.getAudioTracks()]),{mimeType:type,videoBitsPerSecond:5e6}),done=new Promise((yes,no)=>{rec.onstop=yes;rec.onerror=()=>no(new Error('recorder'))});rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 rec.start(500);const began=voice().currentTime;source.start(began);while(true){const t=voice().currentTime-began;if(job.stopped||t>=f.seconds)break;along(f,t);paint(g,f,t);job.tell(t/f.seconds);await new Promise(r=>document.hidden?setTimeout(r,60):requestAnimationFrame(r))}
 try{source.stop()}catch{}quiet();rec.stop();await done;if(job.stopped)return null;const kind=/mp4/.test(type)?'mp4':'webm';return new File(parts,(f.title||FILE)+'.'+kind,{type:'video/'+kind})
}
// Also for the New Year card, which brings its own paint (letter.js). Null when it was stopped, undefined where it cannot be made.
export async function filmOf(f,job){let file;const c=await writer();try{if(c)file=await write(f,c,job)}catch{file=undefined}if(file===undefined&&!job.stopped)file=await record(f,job);return file}
make.onclick=async()=>{
 if(making){making.stopped=true;return}
 if(!mine.length){notice('Add a photo or a goal first.');return goal.focus()}
 if(inside())return elsewhere('a video');
 stop();const words=make.textContent,job=making={stopped:false,tell:v=>{bar.value=v;note.textContent='Making your video: '+Math.round(v*100)+'%'}};make.textContent='Stop';bar.hidden=false;job.tell(0);hold(true);let file;
 try{file=await filmOf(await film(),job)}catch{file=undefined}
 making=null;make.textContent=words;bar.hidden=true;note.textContent='';hold(false);if(job.stopped)return;
 if(!file)return note.textContent='Your browser could not make the video. Open this page in Safari or Chrome.';
 finished(file)
};
function finished(file){
 const url=URL.createObjectURL(file);dialog('<h2>Your board is ready</h2><video id="recapFilm" controls playsinline loop></video><div class="actions">'+(mayShare(file)?'<button class="button" id="recapShare">Post it</button><button class="textBtn" id="recapSave">Save the video</button>':'<button class="button" id="recapSave">Save the video</button>')+'</div>'+(mayShare(file)?'<p class="small">Pick Instagram, WhatsApp or any app you like.</p>':'<p class="small">Then post it as a story or a reel.</p>'),'story27');
 const v=$('#recapFilm');v.src=url;hold(true);v.play().catch(()=>{});if($('#recapShare'))$('#recapShare').onclick=()=>hand(file,true);$('#recapSave').onclick=()=>hand(file,false);
 pop.addEventListener('close',()=>{URL.revokeObjectURL(url);hold(false)},{once:true})
}
document.addEventListener('deskleft',()=>{stop();if(making)making.stopped=true});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();poster()}});
export async function open(from){await fetchKept();if(!name.value)name.value=$('#from').value.trim();if(!song.dataset.set){song.value=yearSong!=='pages'&&SONGS.some(s=>s.id===yearSong)?yearSong:'sky';song.dataset.set=1}list();tellStays();openDesk('recapDesk',from);poster()}
