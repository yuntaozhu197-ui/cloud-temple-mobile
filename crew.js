// Shared lobby order and stable IDs. Skins never change collision or player stats.
export const crew=[
 {name:'橘队长',animal:'橘猫',tag:'港湾领航员',color:'#5ec3ff',coat:0x2256b1,trim:0xffb211,fur:0xf78c2b,eye:0xffac19,light:0xffe8c4},
 {name:'薄荷糖',animal:'白兔',tag:'星音耳机',color:'#61eed9',coat:0x16b7ab,trim:0xff498b,fur:0xfff5ef,eye:0x18d9bf,light:0xfff9f4},
 {name:'飞栗',animal:'小熊猫',tag:'落日飞行员',color:'#ffab50',coat:0x9c4824,trim:0xff6b12,fur:0xd9511c,eye:0xff9a15,light:0xffebca},
 {name:'逐电',animal:'灰狼',tag:'午夜闪电',color:'#64b1ff',coat:0x293265,trim:0x4540ca,fur:0x495278,eye:0x23deff,light:0xc6c8df},
 {name:'桃桃龙',animal:'粉色小恐龙',tag:'莓果风巾',color:'#ff94c5',coat:0x9955d2,trim:0xc092ff,fur:0xff75a4,eye:0x9542da,light:0xffe2b9},
 {name:'竹影',animal:'大熊猫',tag:'青竹斗笠',color:'#8deb8a',coat:0x177464,trim:0x3ba94f,fur:0xfff9e8,eye:0x9ed932,light:0xfff3dc}
]
export const validSkin=n=>Number.isInteger(n)&&n>=0&&n<crew.length
export const skinId=n=>validSkin(n)?n:0
export function outfits(taken,count){
 const pool=spares(taken),ids=[]
 while(ids.length<count){
  if(!pool.length)pool.push(...crew.map((_,i)=>i))
  ids.push(pool.shift())
 }
 return ids
}
export function spares(taken){
 return crew.map((_,k)=>k).filter(k=>!taken.includes(k))
}
