// Oberfläche auf Deutsch oder Englisch. Übersetzt wird nur die Anzeige: gespeicherte Dateien und Links bleiben gleich.
export let SPRACHE='de';
export const setze=s=>{SPRACHE=s==='en'?'en':'de'};
export const t=(de,en)=>SPRACHE==='en'?en:de;
export const zahl=(x,n=1)=>x.toFixed(n).replace('.',t(',','.'));
export function startSprache(){
  try{const g=localStorage.getItem('sprache');if(g==='de'||g==='en')return g}catch{}
  return (navigator.language||'de').toLowerCase().startsWith('de')?'de':'en';
}
export const artName=a=>t(a,{Aufschlag:'Serve',Topspin:'Topspin',Konter:'Drive',Block:'Block',Schupf:'Push',Flip:'Flick'}[a]);
export const seitenName=z=>t(z,{VH:'FH',RH:'BH',Mitte:'Middle'}[z]);

// Feste Texte aus index.html: deutsch -> englisch
export const EN={
 'Neu':'New','Beispiel laden':'Load example','Datei speichern':'Save file','Datei öffnen':'Open file','Link kopieren':'Copy link','Video speichern':'Save video','Trainingsplan':'Training plan',
 'Halle wird aufgebaut …':'Building the hall …','Abspielen':'Play','Stelle im Video':'Position in video',
 'Aufschlag aus':'Serve from','Länge':'Length','Schnitt':'Spin','Schlagart':'Stroke',
 'Ziel: Zone wählen oder den Punkt auf dem Tisch verschieben.':'Target: pick a zone or drag the dot on the table.',
 'Tempo':'Speed','Flughöhe':'Arc height','Schlägerblatt':'Racket angle','Danach einfügen':'Insert after','Zurücksetzen':'Reset','Löschen':'Delete',
 'Kamera und Bild':'Camera and picture','Kamera':'Camera','Zeitlupe':'Slow motion','keine, Echtzeit':'none, real time','leicht am Treffpunkt':'slight at contact','stark am Treffpunkt':'strong at contact','fast Standbild am Treffpunkt':'near freeze at contact',
 'Ansicht':'View','3D mit Tisch von oben':'3D with table from above','nur Tisch von oben':'table from above only','Quer 16:9':'Landscape 16:9','Hoch 9:16 (Handy, Reel)':'Portrait 9:16 (phone, reel)','Quadrat 1:1':'Square 1:1',
 'Text im Bild':'Caption','Schlag anzeigen':'show stroke','Flugbahn':'Trail','Linie hinter dem Ball':'line behind the ball',
 'Trikots und Banden':'Shirts and barriers','Spieler A':'Player A','Spieler B':'Player B','Banden':'Barrier text',
 'Schläge eingeben':'Enter strokes','Wohin?':'Where to?','Schlag (sonst automatisch)':'Stroke (else automatic)','Tasten':'Keys',
 'Schnelleingabe: nur wohin, z. B. rh vh mitte':'Quick input: just where, e.g. bh fh middle',
 'A':'S','T K B S F':'T D B P F','R M V':'1 2 3',
 'Aufschlag':'Serve','Topspin, Konter, Block, Schupf, Flip':'Topspin, drive, block, push, flick','Platzierung: RH, Mitte, VH (oder 1, 2, 3). Reicht allein, der Schlag kommt dann automatisch':'Target: backhand, middle, forehand. That alone is enough, the stroke follows automatically',
 'zwischen lang und kurz wechseln, bleibt dann so stehen':'switch between long and short, stays that way','Aufschlag mit Unterschnitt oder Oberschnitt':'serve with backspin or topspin','Hand wechseln':'switch hand','anderen Schlag auswählen und ändern':'select and change another stroke',
 'am Ende weiter eingeben':'continue at the end','Entf, Rücktaste':'Del, Backspace','Schlag löschen':'delete stroke','Strg + Z':'Ctrl + Z','rückgängig':'undo','Leertaste':'Space','abspielen und anhalten':'play and pause',
 'Schließen':'Close','Auflösung':'Resolution','720p, geht schneller':'720p, faster','Bilder/s':'Frames/s','Video rechnen':'Render video',
 'Übung und Trainingsplan':'Drill and training plan','Diese Übung':'This drill','Name der Übung':'Drill name','Beschreibung dazu (freiwillig)':'Description (optional)',
 'Übung in den Plan übernehmen':'Add drill to plan','Titel des Plans':'Plan title','z. B. Falkenberg':'e.g. Falkenberg','z. B. Training Dienstag':'e.g. Tuesday practice',
 'Noch leer. Übungen oben übernehmen, Aufwärmen und anderes als freien Teil dazu.':'Still empty. Add drills above; warm-up and other things go in as free parts.',
 'Aufwärmen hinzufügen':'Add warm-up','Freien Teil hinzufügen':'Add free part','Ganzer Plan':'Whole plan','PDF herunterladen':'Download PDF','Was zeigen':'What to show',
};
