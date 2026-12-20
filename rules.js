export const TEAM=4,COUNT=TEAM*2,GOAL=45,DUEL_GOAL=30,LIMIT=180
export const sides=['蓝队','红队']
export const entries=Array.from({length:COUNT},(_,i)=>Math.floor(i/2)+(i%2)*TEAM)
export const preset=[0,3,2,1,0,4,2,1]

const jobs={hold:1,wing:2,rear:3,roof:4,window:4,return:5,second:5}
export const dutyNames=['','抢点','侧翼','掩护','高位','补位','投烟']
export const duty=(a,time)=>a.smokingUntil>time?6:jobs[a.role]||0
