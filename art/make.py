# python3 art/make.py  — redraws art/*.webp and art/sample-wardrobe.jpg
import asyncio,base64,io,subprocess,pathlib,os
from PIL import Image,ImageFilter,ImageChops
from playwright.async_api import async_playwright
here=pathlib.Path(__file__).parent
bundle='/tmp/draw.bundle.js'
subprocess.run(['node_modules/.bin/esbuild','art/draw.js','--bundle','--format=iife','--global-name=Draw','--loader:.jpg=dataurl','--loader:.webp=dataurl','--outfile='+bundle],cwd=here.parent,check=True,capture_output=True)
png=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/google-chrome'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--disable-background-networking'])
        page=await b.new_page(viewport={'width':1700,'height':1300})
        page.on('pageerror',lambda e:print('ERROR',e))
        await page.emulate_media(reduced_motion='reduce')
        await page.set_content('<body style="margin:0"></body>')
        await page.add_script_tag(path=bundle)
        for name,call in [('room','Draw.room(1440,1000)'),('car','Draw.boot(1440,1000)')]:
            r=await page.evaluate(call)
            if 'list' in r:print(r['list'],'moving',r['last'])
            for k in ('base','part'):
                im=png(r[k]).convert('RGBA').resize((720,500),Image.LANCZOS)
                im.save(here/f'start-{name}-{k}.webp',quality=80,method=6)
        shot=png(await page.evaluate('Draw.photo(2880,2160)')).convert('RGB').resize((1440,1080),Image.LANCZOS)
        shot=shot.filter(ImageFilter.GaussianBlur(.5))
        noise=Image.effect_noise(shot.size,4).convert('L')
        shot=ImageChops.add(shot,Image.merge('RGB',(noise,)*3),scale=1,offset=-128)
        shot.save(here/'sample-wardrobe.jpg',quality=70)
        await b.close()
asyncio.run(main())
for f in sorted(here.glob('*.webp'))+[here/'sample-wardrobe.jpg']:print(f.name,f.stat().st_size//1024,'KB')
