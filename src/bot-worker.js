import {analyzeBot} from './bot-search.js';

self.onmessage=({data})=>{
  const {choices,profile}=analyzeBot(data);
  self.postMessage({choices,profile});
};
