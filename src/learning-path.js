import { LESSONS, getLesson } from './lessons.js';
import { challenges } from './challenges.js';

// Completing one variation earns the course's path step; extra variations are optional.
// Checkpoints require every puzzle in their fixed set. The library remains open to everyone.
export const LEARNING_UNITS = [
 {id:'foundations',title:'Foundations',description:'Development, central control and safe king positions.',lessons:['italian','london','scotch'],puzzles:['m01','c01','f03']},
 {id:'central-play',title:'Fight for the center',description:'Learn pawn structures, exchanges and solid defenses.',lessons:['queens-gambit','caro-kann','french'],puzzles:['m03','f01','c03']},
 {id:'initiative',title:'Build the initiative',description:'Play actively and adapt to different opening responses.',lessons:['ruy-lopez','sicilian','vienna','kings-indian'],puzzles:['f02','m05','c04']},
 {id:'gambits',title:'Risk and reward',description:'Explore attacking sacrifices and learn when they are worth the risk.',lessons:['evans-gambit','kings-gambit','danish-gambit','alien-gambit'],puzzles:['f05','m07','m09']}
];
const validVariation=(id,index)=>Number.isInteger(index)&&index>=0&&index<(getLesson(id)?.variations.length||0);
export function learningPath(lessonProgress={},checkpoints=[]){
 const passed=new Set(Array.isArray(checkpoints)?checkpoints:[]);
 let previousDone=true,completed=0,next=null;
 const units=LEARNING_UNITS.map(unit=>{
   const nodes=[...unit.lessons.map(id=>{
     const course=getLesson(id);
     const done=new Set(Array.isArray(lessonProgress?.[id])?lessonProgress[id].filter(i=>validVariation(id,i)):[]).size;
     return {id,type:'lesson',title:course.title,description:course.description,complete:done>0,done,total:course.variations.length,kind:course.kind};
   }),{id:unit.id,type:'checkpoint',title:'Tactical checkpoint',description:unit.puzzles.length+' chess puzzles',complete:passed.has(unit.id),done:passed.has(unit.id)?unit.puzzles.length:0,total:unit.puzzles.length}];
   const annotated=nodes.map(n=>{
     const state=n.complete?'complete':previousDone?'ready':'locked';
     if(n.complete)completed++;
     const node={...n,state,unit:unit.id};
     if(!next&&state==='ready')next=node;
     previousDone=previousDone&&n.complete;
     return node;
   });
   return {...unit,nodes:annotated,completed:annotated.filter(n=>n.complete).length};
 });
 const total=units.reduce((sum,u)=>sum+u.nodes.length,0);
 return {units,completed,total,next};
}
export function checkpointIndices(id){
 const unit=LEARNING_UNITS.find(u=>u.id===id);
 return unit?unit.puzzles.map(p=>challenges.findIndex(q=>q.id===p)).filter(i=>i>=0):[];
}
export function variationCount(lessonProgress={}){
 return LESSONS.reduce((sum,l)=>sum+new Set(Array.isArray(lessonProgress?.[l.id])?lessonProgress[l.id].filter(i=>validVariation(l.id,i)):[]).size,0);
}
