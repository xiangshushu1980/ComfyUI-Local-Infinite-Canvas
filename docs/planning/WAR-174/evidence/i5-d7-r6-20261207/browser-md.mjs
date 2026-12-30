import {createRequire} from 'node:module';import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const b=await chromium.launch({headless:true,executablePath:'/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--host-resolver-rules=MAP canvas.localhost 127.0.0.1','--no-proxy-server','--disable-gpu']});
try {const p=await b.newPage({viewport:{width:1800,height:1100}}); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('http://canvas.localhost/canvas/war174-i5-d7'); await p.waitForTimeout(2500);
const names=['玻璃房','怀表交付与来历转述','江澄的旧站记忆','末班车取消与陌生来电警告'];
await p.getByRole('button',{name:'居中聚焦',exact:true}).click().catch(e=>console.log('fit',e.message));await p.waitForTimeout(500);
for(const name of names){try {await p.getByText(name,{exact:true}).first().click({timeout:2500});await p.getByTitle('打开绑定的专业正文',{exact:true}).click({timeout:2500});await p.waitForTimeout(700); console.log('MD opened',name);}catch(e){console.log('MD fail',name,e.message.slice(0,350));}}
await p.getByRole('button',{name:'居中聚焦',exact:true}).click().catch(()=>{});await p.waitForTimeout(600);
await p.screenshot({path:new URL('./browser-md.png',import.meta.url).pathname});
console.log((await p.locator('body').innerText()).slice(-5000));
await p.reload();await p.waitForTimeout(2200);console.log('reload', (await p.locator('body').innerText()).match(/专业正文：MD-\d+@1/g));
}finally{await b.close()}
