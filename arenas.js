// All distances are world units. Flank coordinates are in the local frame of each spawn.
export const arenas=[
 {name:'旧港工业区',point:'中转广场',lanes:['仓库长廊','集装箱道'],tag:'厂房货梯 · 港区暗道',flank:[[27,29],[27,11],[4,11]],accent:0xffb744,base:0x888586,wall:0xc4bbae,edge:0x354557,sky:0x477396,fog:0xd6bea2,sun:0xffda99},
 {name:'极昼雪站',point:'极地枢纽',lanes:['松林栈道','雷达站'],tag:'冰晶洞廊 · 履带雪车',flank:[[30,34],[31,12],[26,0]],accent:0xff6129,base:0xe6f6ff,wall:0xc5e3f2,edge:0x295071,sky:0x3389c5,fog:0xe1f3ff,sun:0xfff9f0},
 {name:'赤砂集市',point:'琉璃水庭',lanes:['陶罐街','织坊'],tag:'彩棚货车 · 拱廊屋顶',flank:[[26,32],[26,13],[21,4]],accent:0x119f9b,base:0xf3c58a,wall:0xffcd8e,edge:0x9e4d33,sky:0x4095b6,fog:0xffe0b3,sun:0xffdfae},
 {name:'霓虹云城',point:'能源中枢',lanes:['空轨下街','光栅大道'],tag:'空轨双层 · 地下通道',flank:[[22,29],[19,8],[17,0]],accent:0x53ffeb,base:0x495476,wall:0x675c91,edge:0x232542,sky:0x1d1552,fog:0x9666bb,sun:0xc5cdfd},
 {name:'青岚庭院',point:'落樱台',lanes:['竹影回廊','飞檐小径'],tag:'竹林木车 · 临水升降台',flank:[[23,34],[25,16],[19,4]],accent:0xe65237,base:0xbcbcad,wall:0xffecd0,edge:0x18454a,sky:0x6eabd0,fog:0xf8dbe0,sun:0xffebd7},
 {name:'月蚀擂台',point:'刀战',duel:true,lanes:[],tag:'专属刀战 · 30 淘汰',accent:0xffc461,base:0x292647,wall:0x913657,edge:0x191532,sky:0x161036,fog:0x805799,sun:0xffd9bf}
]
export const DUEL=5
export const validMap=id=>Number.isInteger(id)&&id>=0&&id<arenas.length
export const mapId=id=>validMap(id)?id:0
