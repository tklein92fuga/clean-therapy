const {chromium}=require('playwright-core'),assert=require('node:assert')
;(async()=>{
let b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1280,height:800}})
p.on('pageerror',console.error)
p.setDefaultTimeout(7500)
const click=t=>p.getByText(t,{exact:true}).click()
await p.goto(require('url').pathToFileURL(process.cwd()+'/dist/index.html').href)
await p.waitForSelector('nav');await p.waitForTimeout(500);await p.screenshot({path:'game.jpg'})
assert(!/Remove all caps|Refit all/.test(await p.locator('body').innerText()))
await p.mouse.move(640,70)
const frames=async()=>p.evaluate(async()=>{
 let samples=[]
 for(let i=0;i<16;i++){
 await new Promise(requestAnimationFrame)
 const c=document.createElement('canvas');c.width=128;c.height=80;c.getContext('2d').drawImage(document.querySelector('canvas'),0,0,128,80)
 samples.push(c.toDataURL())
 }
 return [new Set(samples).size,new Set(samples.slice(-3)).size]
})
await p.mouse.wheel(0,-180);console.log('zoom frames',await frames())
await p.keyboard.down('d');await p.waitForTimeout(300);await p.keyboard.up('d');console.log('coast frames',await frames())
await p.locator('[title="Reset camera"]').click();await p.waitForTimeout(400)
await p.keyboard.press('5');await p.mouse.click(640,387);await p.waitForSelector('.caps small');await p.waitForTimeout(800)
await p.evaluate(()=>{
window.onpagehide=null
let s=JSON.parse(localStorage.therapy4)
s.dirt.forEach(d=>{d.hp=0;s.rinse[d.id]=1})
s.off=[0];s.rinse[0]=0
Object.assign(s.dirt.find(d=>d.i===5),{id:0,hp:1,x:-7.5,z:-2,wet:0})
localStorage.therapy4=JSON.stringify(s)})
await p.reload();await p.waitForSelector('nav');await p.waitForTimeout(600)
await p.screenshot({path:'tray.jpg'});await p.mouse.click(1017,315)
await p.getByText('1 in water').waitFor();await p.mouse.move(800,310);await p.screenshot({path:'inline.jpg'})
const rub=async n=>{await p.mouse.move(1008,450);await p.mouse.down();for(let j=0;j<n;j++)await p.mouse.move(j%2?1008:1026,450,{steps:4});await p.mouse.up();await p.waitForTimeout(500)}
const report=()=>p.evaluate(()=>{let s=JSON.parse(localStorage.therapy4);return [s.dirt.find(d=>d.i===5).hp,s.rinse[0]]})
const border=async i=>p.locator('nav button').nth(i).evaluate(el=>getComputedStyle(el).boxShadow)
assert((await border(5)).includes('255, 100, 25'))
await p.mouse.click(1017,450);await p.getByText('1 in water').waitFor()
await p.keyboard.press('4');await rub(5);console.log('cloth first',await report());assert.deepEqual(await report(),[1,0])
await p.keyboard.press('6');await rub(18);console.log('swab',await report());assert.deepEqual(await report(),[.24,0])
assert((await border(3)).includes('0, 140, 214'));await p.keyboard.press('4');await rub(2);const mid=await report();console.log('partial wipe',mid);assert(mid[0]>0 && mid[0]<.24 && mid[1]>0 && mid[1]<1);await rub(18);await p.waitForTimeout(1200);console.log('final wash',await report());assert.deepEqual(await report(),[0,1])
await p.mouse.move(800,315);await p.waitForTimeout(300)
await p.getByText('Click clean caps without a ring to return them to the mat').waitFor()
assert(!(await border(3)).includes('0, 140, 214'))
await p.mouse.click(1017,450)
await p.getByText(/1 wet/).waitFor();await p.screenshot({path:'wet.jpg'})
await p.mouse.click(1017,315);await p.waitForTimeout(600);assert.equal(await p.locator('[role=dialog]').count(),0)
await p.mouse.down();await p.waitForTimeout(2900);await p.mouse.up();await p.waitForTimeout(800)
let st=await p.evaluate(()=>JSON.parse(localStorage.therapy4));console.log('dry, still on mat',st.moisture,st.off);assert.equal(st.moisture[0],0);assert.deepEqual(st.off,[0])
await p.mouse.click(1017,315)
await p.waitForSelector('[role=dialog]');console.log(await p.locator('[role=dialog]').innerText())
await p.waitForSelector('.comparison img[alt="Restored keyboard"]');await p.screenshot({path:'finish.jpg'});await click('Restart');await p.waitForSelector('nav');await p.waitForTimeout(800);console.log(await p.locator('section').innerText())
await p.evaluate(()=>{window.onpagehide=null;let s=JSON.parse(localStorage.therapy4);s.dirt.forEach(d=>{d.hp=0;s.rinse[d.id]=1});localStorage.therapy4=JSON.stringify(s)})
await p.reload();await click('Change keyboard');await click('Rosewood 60 · Sandbox');await p.waitForTimeout(1200);console.log(await p.locator('header').innerText())
await p.evaluate(()=>{window.onpagehide=null;let s=JSON.parse(localStorage.therapy4);s.off=Array.from({length:26},(_,j)=>j);s.inWater=s.off.slice(0,12);localStorage.therapy4=JSON.stringify(s)})
await p.reload();await p.getByText('12 in water').waitFor();await p.waitForTimeout(900);await p.screenshot({path:'mixed.jpg'})
await p.evaluate(()=>{window.onpagehide=null;let s=JSON.parse(localStorage.therapy4);s.off=[];s.inWater=[];s.dirt.forEach(d=>{d.hp=0;s.rinse[d.id]=1});s.dirt.find(d=>d.i===2).hp=1;localStorage.therapy4=JSON.stringify(s)})
await p.reload();await click('Find last dirt');console.log(await p.locator('section').innerText());await p.evaluate(()=>{window.onpagehide=null;let s=JSON.parse(localStorage.therapy4);s.off=[];s.inWater=[];s.dirt.forEach(d=>d.hp=0);Object.assign(s.dirt[0],{i:0,x:0,z:0,gap:true,under:false,hp:1});localStorage.therapy4=JSON.stringify(s)})
await p.reload();await p.waitForSelector('nav');await p.keyboard.press('6');await p.mouse.move(436,356);await p.mouse.down();await p.waitForTimeout(800);await p.mouse.up();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.therapy4).dirt[0].hp),1);console.log('Swab leaves dust')
await p.keyboard.down('d');await p.waitForTimeout(500);await p.keyboard.up('d');await p.locator('[title="Reset camera"]').click()
await p.keyboard.press('1');await p.mouse.click(436,356);await p.waitForTimeout(700);assert.equal(await p.locator('[role=dialog]').count(),0)
await p.mouse.down();await p.waitForSelector('[role=dialog]');await p.mouse.up();console.log('Air sustained OK')
await b.close()})().catch(e=>{console.error(e);process.exit(1)})














