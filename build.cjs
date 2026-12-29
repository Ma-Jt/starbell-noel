const fs=require('fs'),esbuild=require('esbuild'),read=f=>fs.readFileSync(f,'utf8'),data=f=>fs.readFileSync(f).toString('base64')
async function build(){
 const test=process.argv.includes('--test')
 const src=(await esbuild.build({entryPoints:['src/main.js'],minify:true,bundle:true,format:'iife',target:['es2020'],legalComments:'none',charset:'utf8',write:false,define:{__TEST__:JSON.stringify(test)}})).outputFiles[0].text
 const notices=['three','lucide','@fontsource/great-vibes'].map(k=>k+'\n'+read('node_modules/'+k+'/LICENSE')).join('\n\n')
 const values={SPRITES:read('assets/atlas.json'),STYLE:read('src/style.css'),VIBES:data('node_modules/@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2'),BACKGROUND:data('assets/winter.webp'),VERTICAL:data('assets/portrait.webp'),
 EMBED:read('camera/embed.html')+'\n<!--\n'+notices.replaceAll('-->','-- >')+'\n-->', JS:src.replace(/<\/script/ig,'<\\/script')}
 const output=read('src/shell.html').replace(/%%([A-Z]+)%%/g,(_,key)=>values[key])
 const file=test?'checks/app.html':'docs/index.html'
 fs.mkdirSync(test?'checks':'docs',{recursive:true})
 fs.writeFileSync(file,output)
 console.log(file,fs.statSync(file).size,'bytes')
}
build().catch(e=>{console.error(e);process.exit(1)})
