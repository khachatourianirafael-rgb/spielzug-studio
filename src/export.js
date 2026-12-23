// Video Bild für Bild rechnen und als MP4 speichern. Läuft ganz im Browser.
import {Muxer,ArrayBufferTarget} from '../vendor/mp4-muxer.mjs';
import {t} from './sprache.js';
export async function codec(w,h,fps,rate){
  if(!('VideoEncoder' in window))return null;
  for(const [c,m] of [['avc1.640033','avc'],['avc1.4d0033','avc'],['avc1.42003e','avc'],['vp09.00.51.08','vp9'],['av01.0.12M.08','av1']]){
    const cfg={codec:c,width:w,height:h,framerate:fps,bitrate:rate,...(m==='avc'?{avc:{format:'avc'}}:{})};
    try{if((await VideoEncoder.isConfigSupported(cfg)).supported)return {cfg,m}}catch{}}
  return null;
}
export async function exportiere({breite,hoehe,fps,dauer,bild,fortschritt,abbruch}){
  const rate=Math.round(breite*hoehe*fps*.14),c=await codec(breite,hoehe,fps,rate);
  if(!c)throw new Error(t('Dieser Browser kann keine Videos speichern. Bitte Chrome, Edge oder ein aktuelles Safari nehmen.','This browser cannot save videos. Please use Chrome, Edge or a recent Safari.'));
  const muxer=new Muxer({target:new ArrayBufferTarget(),video:{codec:c.m,width:breite,height:hoehe,frameRate:fps},fastStart:'in-memory'});
  let fehler=null;const enc=new VideoEncoder({output:(k,m)=>muxer.addVideoChunk(k,m),error:e=>fehler=e});enc.configure(c.cfg);
  const n=Math.max(1,Math.round(dauer*fps));
  for(let i=0;i<n;i++){
    if(abbruch&&abbruch()){enc.close();return null}
    if(fehler)throw fehler;
    const f=new VideoFrame(bild(i/fps),{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
    enc.encode(f,{keyFrame:i%(fps*2)===0});f.close();
    while(enc.encodeQueueSize>6)await new Promise(r=>setTimeout(r,2));
    if(i%3===0){fortschritt&&fortschritt((i+1)/n);await new Promise(r=>setTimeout(r,0))}
  }
  await enc.flush();if(fehler)throw fehler;muxer.finalize();
  return {blob:new Blob([muxer.target.buffer],{type:'video/mp4'}),bilder:n,codec:c.m};
}
