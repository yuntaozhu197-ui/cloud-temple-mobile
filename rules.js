export const TEAM=5,COUNT=TEAM*2,GOAL=45,LIMIT=180
export const sides=['蓝队','红队']
export const entries=Array.from({length:COUNT},(_,i)=>Math.floor(i/2)+(i%2)*TEAM)
export const preset=[0,3,2,1,4,0,3,2,1,5]
