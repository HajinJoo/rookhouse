import {analyzeBot} from './bot-search.js';
import {ponderReply} from './bot-ponder.js';

self.onmessage=({data})=>{
  if(data.ponder){self.postMessage(ponderReply(data));return;}
  const {choices,profile}=analyzeBot(data);
  self.postMessage({choices,profile});
};
