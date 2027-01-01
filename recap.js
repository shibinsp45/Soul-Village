// A New Year card as an upright film for a story: letter.js paints it, this writes the file, with the song of the card. It is made on this device.
const W=1080,H=1920,FPS=30,A='assets/newyear/';
const sheet=(w,h,draw)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);draw(c.getContext('2d'));return c};
let room;const sounds={},voice=()=>room??=new (window.AudioContext||window.webkitAudioContext)();
const bytes=id=>sounds[id]??=fetch(A+'recap/'+id+'.aac').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(e=>{delete sounds[id];throw e}),tune=async id=>voice().decodeAudioData((await bytes(id)).slice(0));
// Where the browser can write one picture after another it does, quicker than the film lasts; elsewhere it films the canvas.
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
   if(job.stopped)return null;if(fault)throw fault;f.paint(g,f,i/FPS);const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(frame,{keyFrame:i%60===0});frame.close();
   if(i%5===0){job.tell(i/many);await rest(0)}while(enc.encodeQueueSize>5&&!fault&&!job.stopped)await rest(4)
  }
  await enc.flush();if(fault)throw fault
 }finally{if(enc.state!=='closed')enc.close();canvas.width=canvas.height=0}
 // The song is in the frames of its own already; each goes into the film as it is.
 const a=new Uint8Array(await bytes(f.s.id)),step=1024e6/44100;for(let p=0,n=0;p+7<a.length;n++){const size=(a[p+3]&3)<<11|a[p+4]<<3|a[p+5]>>5,skip=a[p+1]&1?7:9;if(a[p]!==255||size<=skip||n*step/1e6>f.seconds)break;mux.addAudioChunkRaw(a.slice(p+skip,p+size),'key',Math.round(n*step),Math.round(step),n?undefined:{decoderConfig:{codec:'mp4a.40.2',numberOfChannels:2,sampleRate:44100,description:new Uint8Array([18,16])}});p+=size}
 mux.finalize();return new File([target.buffer],f.title+'.mp4',{type:'video/mp4'})
}
async function record(f,job){
 const type=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported?.(t)),canvas=sheet(720,1280,g=>g.setTransform(720/W,0,0,1280/H,0,0));if(!type||!canvas.captureStream)return undefined;
 const g=canvas.getContext('2d'),sound=await tune(f.s.id),into=voice().createMediaStreamDestination(),source=voice().createBufferSource();await voice().resume();source.buffer=sound;source.connect(into);f.paint(g,f,0);
 const parts=[],rec=new MediaRecorder(new MediaStream([...canvas.captureStream(FPS).getVideoTracks(),...into.stream.getAudioTracks()]),{mimeType:type,videoBitsPerSecond:5e6}),done=new Promise((yes,no)=>{rec.onstop=yes;rec.onerror=()=>no(new Error('recorder'))});rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 rec.start(500);const began=voice().currentTime;source.start(began);while(true){const t=voice().currentTime-began;if(job.stopped||t>=f.seconds)break;f.paint(g,f,t);job.tell(t/f.seconds);await new Promise(r=>document.hidden?setTimeout(r,60):requestAnimationFrame(r))}
 try{source.stop()}catch{}rec.stop();await done;if(job.stopped)return null;const kind=/mp4/.test(type)?'mp4':'webm';return new File(parts,f.title+'.'+kind,{type:'video/'+kind})
}
// Null when it was stopped, undefined where it cannot be made.
export async function filmOf(f,job){let file;const c=await writer();try{if(c)file=await write(f,c,job)}catch{file=undefined}if(file===undefined&&!job.stopped)file=await record(f,job);return file}
