"""Test im echten Browser. Aufruf: python3 test/browser.py http://127.0.0.1:8080/ ausgabeordner
Klickt die Oberfläche durch, rechnet jede Kamerafahrt und speichert kurze Videos in drei Formaten."""
import sys,base64,json
from playwright.sync_api import sync_playwright
U,O=sys.argv[1],sys.argv[2]
START=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def auf(b,F,**k):
    g=b.new_page(reduced_motion='reduce',**{'locale':'de-DE',**k});g.add_init_script("if(!localStorage.getItem('sprache'))localStorage.setItem('sprache','de')");g.on('pageerror',lambda e:F.append(str(e)));g.on('console',lambda m:F.append(m.text) if m.type=='error' else None)
    g.goto(U);g.wait_for_function('window.studio',timeout=60000);g.wait_for_timeout(600);return g
with sync_playwright() as p:
    b=p.chromium.launch(args=START);F=[];g=auf(b,F,viewport={'width':1440,'height':900},accept_downloads=True)
    z=lambda x:g.evaluate('studio.Z.'+x);kn=g.locator('.knoten')
    def ok(n,x):
        print('ok  ' if x else 'FEHLT',n)
        if not x:F.append(n)
    kn.nth(2).click();ok('Knoten auswählen',g.inner_text('#stitel')=='Schlag 3, Spieler A')
    ok('Schupf auf Unterschnitt erlaubt, Block nicht',g.locator('#art button',has_text='Schupf').is_enabled() and g.locator('#art button',has_text='Block').is_disabled())
    g.locator('#art button',has_text='Schupf').click();ok('falscher Folgeschlag rot',g.locator('.knoten.falsch').count()==1);g.screenshot(path=O+'/falsch.png')
    g.locator('.knoten.falsch').click();g.locator('#warum button').click();ok('passend machen',g.locator('.knoten.falsch').count()==0)
    n=kn.count();g.locator('#plus').click();g.locator('#eart button:enabled').first.click();ok('Schlag anhängen',kn.count()==n+1 and 'wohin?' in kn.nth(n).inner_text())
    g.locator('#eziel button',has_text='Mitte').click();ok('dann Platzierung',z(f'liste[{n}].ziel')=='Mitte');g.locator('#weg').click();ok('Schlag löschen',kn.count()==n)
    # nur wohin: der Schlag kommt automatisch
    g.locator('#neu').click()
    for x in ['RH','RH','VH','RH','Mitte']:g.locator('#eziel button',has_text=x).click()
    ok('nur wohin eingeben',[y['art'] for y in z('liste')]==['Aufschlag','Block','Topspin','Block','Topspin'])
    g.locator('#text').fill('rh vh rh vh');ok('Textzeile nur mit Seiten',kn.count()==4 and g.inner_text('#textinfo')=='')
    # nur mit der Tastatur
    g.locator('#neu').click();ok('Aufschlag ist erst einmal lang',z('liste[0].laenge')=='lang')
    for t in 'l r s l v t r':
        if t!=' ':g.keyboard.press(t)
    ok('Tasten: Aufschlag kurz RH, Schupf lang VH, Topspin RH',g.input_value('#text')=='A: Aufschlag kurz US in RH\nB: RH-Schupf lang in VH\nA: VH-Topspin in RH')
    g.keyboard.press('s');ok('Taste meldet unmöglichen Schlag',kn.count()==3 and 'nicht schupfen' in g.inner_text('#emeldung'))
    g.keyboard.press('b');g.keyboard.press('k');g.screenshot(path=O+'/eingabe.png');g.keyboard.press('2');ok('Schlag vor der Platzierung noch änderbar',kn.count()==4 and z('liste[3].art')=='Konter' and z('liste[3].ziel')=='Mitte')
    g.keyboard.press('Control+z');g.keyboard.press('Control+z');g.keyboard.press('Control+z');ok('Strg+Z',kn.count()==3)
    for t in ['ArrowLeft','ArrowLeft','l']:g.keyboard.press(t)
    ok('Pfeil und L ändern den Schupf auf kurz',z('liste[1].laenge')=='kurz' and g.locator('.knoten.falsch').count()==1);g.keyboard.press('l');g.keyboard.press('Enter');g.keyboard.press('Delete');ok('Entf löscht den letzten',kn.count()==2)
    g.locator('#neu').click()
    for t in 'lrsrsmsv':g.keyboard.press(t)
    ok('kurz bleibt stehen',[x['laenge'] for x in z('liste')]==['kurz']*4)
    for t in 'lsvsr':g.keyboard.press(t)
    ok('lang bleibt nach L stehen',[x['laenge'] for x in z('liste')]==['kurz']*4+['lang']*2)
    g.locator('#beispiel').select_option(index=1)
    kn.nth(1).click();g.locator('#davor').click();ok('Schlag einfügen',kn.count()==n+1)
    g.locator('#beispiel').select_option(index=1);kn.nth(2).click();c=g.locator('#ziel canvas').bounding_box();g.mouse.click(c['x']+c['width']*.5,c['y']+40);ok('Ziel auf dem Tisch',z('liste[2].ziel')=='Mitte' and 'zielx' in json.dumps(z('liste[2]')))
    ok('keine Feinregler',g.locator('#tempo,#bogen,#blatt').count()==0)
    g.locator('#text').fill('B: Aufschlag kurz US in Mitte\nA: Flip in VH\nB: VH-Konter diagonal');ok('Schnelleingabe',kn.count()==3 and z('start')=='B')
    g.locator('#text').fill('A: Aufschlag kurz\nB: Topspin');ok('Schnelleingabe meldet Fehler','nur Schupf oder Flip' in g.inner_text('#textinfo'))
    g.locator('#beispiel').select_option(index=1)
    with g.expect_download() as d:g.locator('#speichern').click()
    d.value.save_as(O+'/spielzug.json');g.locator('#neu').click();ok('Neu',kn.count()==1);g.locator('#oeffnen').set_input_files(O+'/spielzug.json');g.wait_for_timeout(400);ok('Datei öffnen',kn.count()==5)
    link=g.evaluate("(()=>{document.querySelector('#link').click();return location.href})()")
    g.locator('#play').click();g.wait_for_timeout(900);ok('Abspielen läuft',g.inner_text('#uhr')[:3]!='0,0');g.locator('#play').click()
    g.locator('#seite summary').first.click()
    for k in ['regie','dreh','rund','seite','schraeg','hinten','oben','frei']:
        g.locator('#kamera').select_option(k);g.evaluate('studio.zu(studio.zeit.treffer[2].v-.15)');g.wait_for_timeout(200);g.locator('#rahmen').screenshot(path=f'{O}/kam_{k}.png')
    g.locator('#kamera').select_option('schraeg');g.locator('#ansicht').select_option('beide');g.evaluate('studio.zu(studio.zeit.treffer[2].v+.8)');g.wait_for_timeout(200);g.locator('#rahmen').screenshot(path=O+'/beide.png')
    g.locator('#ansicht').select_option('2d');g.wait_for_timeout(200);g.locator('#rahmen').screenshot(path=O+'/2d.png')
    # Videos: kurz und klein, damit es ohne Grafikkarte geht
    for name,w,h,fm,kam,an in [('quer',640,360,'16:9','dreh','3d'),('hoch',360,640,'9:16','regie','beide'),('quadrat',400,400,'1:1','schraeg','2d')]:
        g.evaluate("([f,k,a])=>{const o=JSON.parse(JSON.stringify(studio.Z));o.liste=o.liste.slice(0,3);Object.assign(o,{format:f,kamera:k,ansicht:a,lupe:'leicht'});studio.lade(o)}",[fm,kam,an])
        r=g.evaluate("async([w,h])=>{const r=await studio.rechne(w,h,15);const a=new Uint8Array(await r.blob.arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return [btoa(s),r.bilder,r.codec,studio.zeit.dauer]}",[w,h])
        open(f'{O}/{name}.mp4','wb').write(base64.b64decode(r[0]));print('Video',name,r[1:])
    # Trainingsplan, PDF und Englisch
    g.locator('#beispiel').select_option(index=2);g.locator('#unotiz').fill('10 Minuten, dann Wechsel.');g.locator('#uin').click();g.locator('#pwarm').click()
    g.locator('#pliste textarea').fill('Einlaufen, Schulterkreisen, 5 Minuten einspielen.');g.locator('#pliste .min').first.fill('10')
    g.locator('#beispiel').select_option(index=3);g.locator('#uin').click();g.locator('#ptitel').fill('Training Dienstag');g.wait_for_timeout(600)
    ok('Plan hat Aufwärmen und zwei Übungen',g.locator('#pliste li').count()==3 and g.locator('#pliste li').first.locator('input').first.input_value()=='Aufwärmen')
    with g.expect_download() as d:g.locator('#pdf').click()
    d.value.save_as(O+'/plan.pdf');ok('PDF',open(O+'/plan.pdf','rb').read(5)==b'%PDF-')
    g.locator('#uebung').screenshot(path=O+'/plan_de.png')
    g.locator('#sprache').select_option('en');g.wait_for_timeout(600)
    ok('Englisch',g.inner_text('#neu')=='New' and g.inner_text('#pdf')=='Download PDF' and g.inner_text('#link')=='Copy link' and g.locator('#art button',has_text='Drive').count()==1)
    g.locator('#neu').click()
    for x in 's 1 3 1'.split():g.keyboard.press(x)
    ok('englische Tasten',g.input_value('#text').startswith('A: Serve long topspin to BH'))
    g.evaluate('scrollTo(0,0)');g.locator('#beispiel').select_option(index=1);g.wait_for_timeout(600);g.screenshot(path=O+'/en.png');g.locator('#uebung').screenshot(path=O+'/blatt_en.png')
    rest=g.evaluate("""(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),o=[];let n;while(n=w.nextNode()){const x=n.nodeValue.trim();if(!n.parentElement.closest('script,style,#sprache,#pliste,#text')&&/[äöüß]|Schlag|Spieler|Übung|Tisch |lang\\b|kurz/i.test(x))o.push(x)}return o})()""")
    ok('kein deutscher Text übrig: '+str(rest[:8]),not rest)
    g.locator('#sprache').select_option('de');ok('zurück auf Deutsch',g.inner_text('#neu')=='Neu')
    h=auf(b,F,viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True);h.screenshot(path=O+'/handy.png',full_page=True)
    ok('Handy ohne Querscrollen',h.evaluate('document.documentElement.scrollWidth<=390'));h.locator('#uebung').screenshot(path=O+'/handy_blatt.png')
    n=b.new_page(locale='de-DE');n.goto(U);n.wait_for_selector('#art button');ok('Neue Besucher sehen Englisch',n.inner_text('#neu')=='New' and n.inner_text('#pdf')=='Download PDF');n.close()
    print('Fehler:',F);b.close();sys.exit(bool(F))
