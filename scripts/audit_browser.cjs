// Run from the repository root; optional audit dependencies are documented in AUDIT.md.
const { chromium, webkit }=require('playwright');
const {default:AxeBuilder}=require('@axe-core/playwright');
const fs=require('fs');
const path=require('path');
const output=process.env.AUDIT_OUTPUT || path.join(require('os').tmpdir(),'portfolio-browser-audit');
fs.mkdirSync(output,{recursive:true});
(async()=>{
const engine=process.argv[2]||'chromium';
const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{}:(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}));
const failures=[];let checks=0;
for(const width of [1440,1280,1024,768,430,375]) {
 const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<=768,reducedMotion:'reduce'});
 const page=await context.newPage();
 page.on('pageerror',e=>failures.push(`JS: ${e.message}`));
 page.on('console',m=>{if(['error','warning'].includes(m.type()))failures.push(`console: ${m.text()}`)});
 page.on('response',r=>{if(r.status()>=400)failures.push(`${r.status()} ${r.url()}`)});
 for(const route of ['index.html','about.html',...fs.readdirSync('projects').map(x=>'projects/'+x)]){
  await page.goto('http://127.0.0.1:8765/'+route);
  await page.evaluate(async()=>{for(const img of document.images){img.loading='eager'} await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});
  const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,broken:[...document.images].filter(x=>!x.naturalWidth).map(x=>x.src),headings:document.querySelectorAll('h1').length}));
  if(layout.overflow||layout.broken.length||layout.headings!==1)failures.push({width,route,layout});
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  if(axe.violations.length)failures.push({width,route,axe:axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});
  if(width<=768){
   await page.locator('.main-header .nav-hamburger').click();
   if(!await page.locator('dialog').evaluate(x=>x.open))failures.push('menu did not open');
   for(let i=0;i<8;i++){await page.keyboard.press('Tab');if(!await page.evaluate(()=>!!document.activeElement.closest('dialog')))failures.push('focus escaped')}
   const menuAxe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
   if(menuAxe.violations.length)failures.push({width,route,menuAxe:menuAxe.violations.map(v=>v.id)});
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>document.body.style.position!=='fixed');
   if(!await page.locator('.main-header .nav-hamburger').evaluate(x=>x===document.activeElement))failures.push('focus not restored');
  }
  if(await page.locator('.slider-container').count()){
   const gallery=page.locator('.slider-container').first();
   await gallery.focus();await page.keyboard.press('End');
   await page.waitForFunction(()=>{const s=document.querySelector('.slider');return Math.round(s.scrollLeft/s.clientWidth)===s.children.length-1});
   await page.keyboard.press('Home');
  }
  checks++;
 }
 if([1440,375].includes(width)){await page.goto('http://127.0.0.1:8765/index.html');await page.evaluate(async()=>{for(const img of document.images) img.loading='eager'; await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});await page.screenshot({path:path.join(output,`${engine}-${width}.png`),fullPage:true})}
 await context.close();
}
fs.writeFileSync(path.join(output,`${engine}-results.json`),JSON.stringify({engine,checks,failures},null,2));console.log(JSON.stringify({engine,checks,failures:failures.length,examples:failures.slice(0,3)},null,2));await browser.close();if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
