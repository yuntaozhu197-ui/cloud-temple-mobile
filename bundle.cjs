const fs=require('fs'),esbuild=require('esbuild')
const read=p=>fs.readFileSync(p,'utf8'),dir='dist/'
fs.mkdirSync(dir,{recursive:true})
const html=read('ui.html').replace('/*STYLE*/',()=>read('style.css')+'\n'+read('online.css')+'\n'+read('wardrobe.css')).replace('MAPDATA',()=>fs.readFileSync('maps.webp').toString('base64')).replace('ATLASDATA',()=>fs.readFileSync('crew-atlas.webp').toString('base64')).replace('COVERDATA',()=>fs.readFileSync('cover3.webp').toString('base64')).replace('/*GAME*/',()=>esbuild.buildSync({entryPoints:['main.js'],loader:{'.ogg':'binary','.mp3':'binary'},bundle:true,write:false,minify:true,target:'es2020',legalComments:'none'}).outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('THREEJS-LICENSE',()=>read('node_modules/three/LICENSE')+'\nQR Code Generator for JavaScript (c) 2009 Kazuhiko Arase, licensed under the MIT terms above.')

fs.writeFileSync(dir+'烬港行动4v4.html',html)
fs.mkdirSync(dir+'server',{recursive:true})
esbuild.buildSync({entryPoints:['server.js'],outfile:dir+'server/host.cjs',bundle:true,minify:true,legalComments:'none',platform:'node',target:'node18',banner:{js:'/*\n'+read('node_modules/ws/LICENSE')+'\n'+read('node_modules/three/LICENSE')+'*/'}})
