import {chromium} from 'playwright'
let b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-vulkan-surface','--enable-features=Vulkan','--use-vulkan=swiftshader',process.env.GL?'--disable-webgpu':'--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
let p=await b.newPage({viewport:{width:1120,height:740}})
p.on('console',e=>console.log(e.text().slice(0,300)));p.on('pageerror',e=>console.log(e))
await p.goto('http://localhost:3000')
await p.waitForTimeout(14000)
console.log(await p.evaluate(async()=>[!!(await navigator.gpu?.requestAdapter()),document.body.innerText.slice(0,300)]))
await p.screenshot({path:'view.jpg'})
for(let [i,v] of [['1','2'],['2','1'],['3','3']]){
await p.selectOption('select:first-of-type >> nth=0',i)
await p.keyboard.press(v);await p.waitForTimeout(3800);await p.screenshot({path:'scratch/v'+i+'.jpg'})}
await b.close()
