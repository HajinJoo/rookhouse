// Local matches are independent of online/bot preferences and accounts.
export const localTypes=['standard','threecheck','hill'];
export const localTimes=[[1,0],[1,1],[3,0],[3,2],[5,0],[5,3],[10,0],[10,5],[15,0],[15,10],[30,0],[60,0]];
export const newLocalSetup=()=>({white:null,black:null,variant:'standard',time:'10:0',minutes:10,increment:0,rotate:false});
const bounded=(value,fallback,min,max)=>value!==''&&Number.isFinite(Number(value))?Math.max(min,Math.min(max,Math.round(Number(value)))):fallback;
const name=(value,fallback)=>String(value??'').trim().slice(0,32)||fallback;
export function localPlayers(setup,username){
 return {white:name(setup.white,username||'Player 1'),black:name(setup.black,'Player 2')};
}
export function localMatchSettings(setup,username){
 const players=localPlayers(setup,username);
 const preset=localTimes.find(([m,i])=>setup.time===m+':'+i);
 const [minutes,increment]=preset||(setup.time==='custom'?[bounded(setup.minutes,10,1,180),bounded(setup.increment,0,0,60)]:[10,0]);
 return {...players,minutes,increment,variant:localTypes.includes(setup.variant)?setup.variant:'standard',rotate:!!setup.rotate};
}
export function localOrientation(turn,rotate,flipped=false,ended=false){
 return rotate&&!ended?turn==='b':flipped;
}
