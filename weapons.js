import {COUNT} from './rules.js'
import {DUEL} from './arenas.js'
const blade=(label,name,dmg,heavy,range,arc,gap,speed,color)=>({
 label,name,dmg,heavy,range,arc,gap,speed,color,melee:true,cap:0,spread:0,zoom:70
})
export const weaponFor=(map,id)=>map===DUEL?(guns[id]?.melee?id:7):(guns[id]&&!guns[id].melee?id:0)
export const guns=[
 {name:'AR-7',label:'突击步枪',cap:30,dmg:32,gap:.115,spread:.009,reload:1.86,kick:.012,range:24,zoom:49,speed:1},
 {name:'SR-8',label:'狙击枪',cap:5,dmg:105,gap:1.18,spread:.035,reload:2.35,kick:.049,range:70,zoom:21,scope:6,speed:.92},
 {name:'DM-3',label:'射手步枪',cap:14,dmg:55,gap:.31,spread:.012,reload:1.76,kick:.024,range:46,zoom:32,scope:3,speed:.97},
 {name:'VX-9',label:'冲锋枪',cap:36,dmg:22,gap:.073,spread:.014,reload:1.47,kick:.0068,range:13,zoom:51,speed:1.065},
 {name:'LM-5',label:'轻机枪',cap:72,dmg:28,gap:.094,spread:.018,reload:3.34,kick:.015,range:29,zoom:48,speed:.87},
 {name:'彗星 · 1发',label:'火箭筒',cap:1,gap:.36,reload:2.85,kick:.044,zoom:55,speed:.88,comet:true},
 {name:'绯焰',label:'霰弹枪',cap:8,dmg:42,gap:.49,spread:.215,reload:1.62,kick:.048,range:9.5,limit:16,zoom:55,speed:.97,scatter:true},
 blade('激光剑','迅光',52,105,2.95,52,.43,1.12,0x42f5ff),
 blade('死神镰刀','横扫',74,128,3.55,79,.79,1,0xc18aff),
 blade('尼泊尔军刀','疾斩',57,110,2.47,62,.35,1.18,0xff9d3c),
 blade('三棱刺','突刺',41,101,3.12,23,.27,1.22,0x5bffad),
 {name:'壁垒',label:'护盾',cap:240,dmg:62,gap:.64,spread:0,reload:3.2,kick:0,range:2.6,zoom:70,speed:.95,shield:true},
 {name:'极光',label:'激光枪',cap:48,dmg:17,gap:.08,spread:0,reload:2.05,kick:.0005,range:36,zoom:45,speed:1,laser:true}]
export const guarding=a=>guns[a.weapon]?.shield&&a.aim>.6&&!a.reload&&a.mag>0&&a.kick<.1&&!a.dead
export const names=[
 '挽弓射天狼','孤影踏山河','败者食尘','深渊凝视者','零度禁区','我方打野在挂机','一枪一个小朋友','你过来啊','北饮狂刀','老默想吃鱼了',
 '长风渡关山','提灯照雪夜','一剑听潮','踏月不留痕','醉里挑灯','白衣过江','山河入梦','半盏浮生','三尺青锋','落日归孤城',
 '雾港夜行人','极昼信号','逆风隼','午夜零号','荒原来客','暗潮回声','雷霆追光者','熄灯以后','黑曜风暴','赤焰流星',
 '队长别回头','我先探个路','网卡不赖我','刚才手滑了','别催在跑了','人菜瘾还大','全村的希望','我真没迷路','键盘有点烫','掩护我吃饭',
 '奶凶小橘猫','糯米熊队长','暴走小笼包','西瓜味汽水','芝士小海豹','兔叽不讲理','今天不吃鱼','柠檬味团子','一只困困鸭','土豆超有劲',
 '今晚有流星','晚风寄信','山海之间','月亮忘关灯','风吹麦浪','北岛听雨','橘色黄昏','云朵收藏家','银河便利店','凌晨三点半',
 '进圈再说','据点钉子户','掩体售后员','蹲在箱子后','别抢我位置','最后一秒翻盘','对面看不见我','路过顺便赢','开局先干饭','赢了请喝奶茶'
]
export function lineup(pref=0){
 let pool=names.map((_,i)=>i).filter(i=>i!==pref)
 for(let i=pool.length-1;i>0;i--){let b=Math.floor(Math.random()*(i+1));[pool[i],pool[b]]=[pool[b],pool[i]]}
 return [pref,...pool.slice(0,COUNT-1)]
}

