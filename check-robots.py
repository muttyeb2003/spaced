# Robot testers: each session is one device, one starting place and random taps.
import sys,json,random,time
from playwright.sync_api import sync_playwright
part,parts=int(sys.argv[1]),int(sys.argv[2]);TOTAL=int(sys.argv[3]) if len(sys.argv)>3 else 220
D=[('Small phone',320,568,1),('Galaxy S8',360,740,1),('iPhone SE',375,667,1),('iPhone 13 mini',375,629,1),('iPhone 15',393,660,1),('Pixel 8',412,732,1),('S24 Ultra',384,700,1),('iPhone 15 Plus',430,740,1),('Galaxy Fold closed',344,780,1),('Galaxy Fold open',768,800,1),('S24 sideways',780,340,1),('iPhone sideways',844,340,1),('iPad mini',744,1000,1),('iPad',820,1060,1),('iPad sideways',1180,740,1),('iPad Pro',1024,1250,1),('Android tablet',800,1150,1),('Small laptop',1280,620,0),('Laptop',1366,650,0),('Laptop 1536',1536,730,0),('Desktop',1920,960,0),('Wide desktop',2560,1290,0)]
U='http://127.0.0.1:4173/index.html'
LIST="""()=>{const d=[...document.querySelectorAll('dialog[open]')].pop(),root=d||document.querySelector('#opening')?.parentElement&&null||document.querySelector('#visual.full')||document;const out=[];document.querySelectorAll('[data-rb]').forEach(e=>delete e.dataset.rb);
for(const b of root.querySelectorAll('button,summary,select,input[type=checkbox],input[type=radio]')){const r=b.getBoundingClientRect();const shown=b.closest('label')||b;if(b.disabled||!shown.checkVisibility({visibilityProperty:true,contentVisibilityAuto:true})||b.closest('[inert]')||(b.tagName!=='INPUT'&&(r.width<2||r.height<2)))continue;
if([...root.querySelectorAll('details:not([open])')].some(x=>x.contains(b)&&b.closest('summary')?.parentNode!==x))continue;
let sc=false;for(let q=b.parentElement;q&&q!==document.body;q=q.parentElement){if(/auto|scroll/.test(getComputedStyle(q).overflowX)&&q.scrollWidth>q.clientWidth+2)sc=true}
b.dataset.rb=out.length;out.push({i:out.length,t:(b.getAttribute('aria-label')||b.innerText||b.name||b.id||'').trim().slice(0,40),k:b.tagName,h:Math.round(r.height),w:Math.round(r.width),a:b.dataset.a||b.dataset.room||b.dataset.pro||b.dataset.house||b.dataset.go||b.id||b.className,off:b.tagName!=='INPUT'&&(r.left<-1||r.right>innerWidth+1),sc})}return out}"""
TAP="""async i=>{const e=document.querySelector('[data-rb="'+i+'"]');if(!e)return 'gone';e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,30));if(!e.isConnected)return 'gone';
const s=e.tagName==='INPUT'?(e.closest('label')||e):e,r=s.getBoundingClientRect();let hit=null;for(const [fx,fy] of [[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75]]){const t=document.elementFromPoint(r.x+r.width*fx,r.y+r.height*fy);if(t&&(s.contains(t)||t.contains(s)&&t.tagName==='LABEL')){hit=null;break}hit=t||'nothing'}
if(hit)return 'covered by '+(hit.outerHTML||hit).slice(0,140)+' at '+[r.x,r.y,r.width,r.height].map(Math.round);
if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.dispatchEvent(new Event('change',{bubbles:true}))}else e.click();return ''}"""
STATE="""()=>{let h=0;const t=document.documentElement.className+location.hash+document.body.innerHTML.replace(/data-rb="\\d+"/g,'')+[...document.querySelectorAll('input,select')].map(e=>e.value+e.checked).join()+[...document.querySelectorAll('dialog')].map(e=>e.open).join()+(document.activeElement?.validationMessage||'');for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h}"""
bad=[];n=0;taps=0;dead={};small={}
with sync_playwright() as p:
    b=None
    for s in range(TOTAL):
        if s%parts!=part:continue
        if n%12==0:
            if b:b.close()
            b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--disable-background-networking'])
        n+=1;dev=D[s%len(D)];R=random.Random(1000+s);place=['template','#packing','#rooms','car','room','house','template','#packing','car','room'][s//len(D)%10]
        c=b.new_context(viewport={'width':dev[1],'height':dev[2]},is_mobile=bool(dev[3]),has_touch=bool(dev[3]),reduced_motion='reduce' if s%3==0 else 'no-preference',color_scheme='dark' if s%2 else 'light')
        c.add_init_script("for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements'])WebGL2RenderingContext.prototype[n]=()=>{}")
        g=c.new_page();g.set_default_timeout(3500);log=[]
        def note(kind,msg):bad.append({'s':s,'dev':dev[0],'kind':kind,'msg':str(msg)[:260],'log':log[-5:]})
        g.on('pageerror',lambda e:note('error',e));g.on('dialog',lambda d:d.dismiss())
        try:
            g.goto(U+(place if place.startswith('#') else ''));g.wait_for_timeout(250)
            if place=='car':
                g.click('[data-go=car]');g.fill('#carQuery',R.choice(['civic','swift','sportage','vezel','tucson','rav4','fit']));g.click('.carRow')
            if place=='template':
                g.goto(U+'#3d');g.reload();g.wait_for_timeout(500);g.evaluate("()=>document.querySelector('#studioTabs [data-room=ideas]').click()");g.wait_for_timeout(200);g.evaluate("n=>document.querySelector('[data-pro=idea'+n+']').click()",R.randint(0,11));g.wait_for_timeout(300)
            if place=='room':
                g.click('[data-go=room]');g.click('#fitting');g.click(f'.kinds button:nth-child({R.randint(1,8)})')
                if R.random()<.5:g.fill('[name=rw]',str(R.randint(180,520)));g.fill('[name=rd]',str(R.randint(180,520)))
                g.click('dialog .primary')
                g.wait_for_function("()=>/yes|no|maybe|idle/.test(document.querySelector('#roomVerdict').className)",timeout=12000)
            if place=='house':g.click('[data-go=house]')
            for k in range(14):
                g.wait_for_timeout(90)
                w=g.evaluate("()=>[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('dialog[open]')].filter(d=>!/hidden|clip/.test(getComputedStyle(d).overflowX)).map(d=>d.scrollWidth-d.clientWidth)]")
                if max(w)>2:note('too wide',w)
                g.evaluate("()=>document.getElementById('opening')?.click()");g.wait_for_timeout(200)
                bs=g.evaluate(LIST)
                if not bs:
                    if g.evaluate("()=>!!document.querySelector('#walkScene,#explore,.explore,#ar')"):break
                    note('stuck','no buttons');break
                if k>1 and dev[3]:
                    for q in bs:
                        if q['k'] in('BUTTON','SUMMARY') and min(q['h'],q['w'])<28:small[q['t']+'|'+str(q['a'])]=[q['w'],q['h'],dev[0]]
                for q in bs:
                    if q['off'] and not q['sc']:note('off screen',q['t']+' '+str(q['a']))
                q=R.choice(bs);log.append(q['t']+'|'+str(q['a']))
                before=g.evaluate(STATE)
                why=g.evaluate(TAP,q['i'])
                if why:
                    if why!='gone':
                        note('cannot tap',q['t']+'|'+str(q['a'])+' '+why);g.screenshot(path=f'/tmp/shots/{s}-{k}.png')
                    continue
                taps+=1
                g.wait_for_timeout(120)
                if q['k']=='BUTTON' and g.evaluate(STATE)==before:dead[q['t']+'|'+str(q['a'])]=dead.get(q['t']+'|'+str(q['a']),0)+1
            for _ in range(4):
                if not g.evaluate("()=>!!document.querySelector('dialog[open]')"):break
                g.keyboard.press('Escape');g.wait_for_timeout(120)
            if g.evaluate("()=>!!document.querySelector('dialog[open]')"):note('will not close',g.evaluate("()=>document.querySelector('dialog[open]').innerText.slice(0,80)"))
            v=g.evaluate("()=>['start','room','packing'].filter(i=>!document.getElementById(i).hidden)")
            if len(v)!=1:note('blank page',v)
        except Exception as e:note('stopped',str(e).split('\n')[0])
        c.close()
        json.dump({'sessions':n,'taps':taps,'bad':bad,'dead':dead,'small':small},open(f'/tmp/robot{part}.json','w'))
    print('done',n,taps)
