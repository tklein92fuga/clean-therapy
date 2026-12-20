const {chromium}=require('playwright-core'),assert=require('node:assert')
;(async()=>{
let b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1280,height:800}})
p.on('pageerror',console.error)
p.setDefaultTimeout(7500)
const click=t=>p.getByText(t,{exact:true}).click()
await p.goto(require('url').pathToFileURL(process.cwd()+'/dist/index.html').href)
await p.waitForSelector('nav');await p.waitForTimeout(500);await p.screenshot({path:'game.jpg'})
await p.evaluate(()=>{window.onpagehide=null;let s=JSON.parse(localStorage.therapy4);s.off=[];s.inWater=[];s.dirt.forEach(d=>{d.hp=0;s.rinse[d.id]=1});Object.assign(s.dirt.find(d=>d.i===2),{hp:1,angle:0,x:0,z:.5,gap:true,under:false,size:.7});localStorage.therapy4=JSON.stringify(s)})
await p.reload();await p.waitForSelector('nav');await p.waitForTimeout(500);await p.keyboard.press('3')
const grip=async()=>{await p.mouse.move(436,375);await p.mouse.down();await p.waitForSelector('#tension',{state:'attached'})}
await grip();await p.mouse.move(436,356,{steps:5});await p.mouse.up();await p.waitForTimeout(850)
assert.equal(await p.locator('#tension').count(),0)
console.log('Short pull',await p.locator('section').innerText())
await grip();await p.mouse.move(436,325,{steps:12});await p.waitForTimeout(250);console.log('Tension',await p.locator('#tension').getAttribute('style',{timeout:1000}));await p.screenshot({path:'taut.jpg'})
await p.mouse.move(435,255,{steps:10});await p.mouse.up();await p.waitForSelector('[role=dialog]');console.log('Full pull',await p.locator('[role=dialog]').innerText())
await b.close()})().catch(e=>{console.error(e);process.exit(1)})

