// Compatibility test on local static preview only. No production host or private endpoint.
import { chromium, webkit, firefox } from 'playwright'
import assert from 'node:assert/strict'
const base='http://localhost:4414'
const results=[]
const options=[
 ['current',null,null],
 ['all-deny','DENY',"'none'"],
 ['window-same-origin','SAMEORIGIN',"'self'"]
]
for(const [name,engine] of Object.entries({chromium,webkit,firefox})){
 const b=await engine.launch({...(name==='firefox'&&process.env.EXE?{executablePath:process.env.EXE}:{})})
 try{
 for(const [mode,xfo,ancestor] of options){
   const p=await b.newPage({reducedMotion:'reduce'})
   const errors=[]
   p.on('console',m=>{if(/frame-ancestors|x-frame-options|refused to frame/i.test(m.text()))errors.push(m.text().slice(0,210))})
   let headers=0
   await p.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin!==base)return route.abort()
    if(route.request().resourceType()!=='document'||!xfo)return route.continue()
    const window=url.pathname==='/window.html'
    const response=await route.fetch()
    if(window)headers++
    await route.fulfill({response,headers:{...response.headers(),'x-frame-options':window?xfo:'DENY','content-security-policy':"base-uri 'self'; object-src 'none'; frame-ancestors "+(window?ancestor:"'none'")}})
   })
   await p.goto(base+'/zh/?try=home')
   const ready=await p.frameLocator('dialog[open] iframe').locator('.demo-home-frame').first().waitFor({timeout:3300}).then(()=>true,()=>false)
   const shell=await p.locator('dialog[open]').count()
   const warming=await p.locator('dialog[open] .warming').count()
   results.push({name,version:b.version(),mode,headers,ready,shell,warming,errors})
   await p.close()
 }
 }finally{await b.close()}
}
console.log(JSON.stringify(results,null,2))
for(const r of results){assert.equal(r.ready,r.mode!=='all-deny');assert.equal(r.shell,1)}
