const p=require('puppeteer-core'),fs=require('fs'),read=a=>fs.readFileSync(a,'utf8'),url=a=>'data:text/javascript;base64,'+Buffer.from(a).toString('base64')
const path='node_modules/three/build/',imports={models:url(read('models.js')),threecore:url(read(path+'three.core.js')),three:url(read(path+'three.module.js').replaceAll('./three.core.js','threecore'))}
;(async()=>{
let b=await p.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
let q=await b.newPage();q.on('pageerror',e=>console.error(e.message.slice(0,150)))
await q.setContent('<script type=importmap>'+JSON.stringify({imports})+'</script><script type=module>'+read('film.js')+'</script>')
await q.waitForFunction('!!window.draw')
for(let n=0;n<60;n++){
let data=await q.evaluate(k=>draw(k,1280),60*Number(process.argv[2])+n)
fs.writeFileSync(n+'.jpg',Buffer.from(data,'base64'))
if(n%10===0)console.log(n)}
}finally{await b.close()}
})()
