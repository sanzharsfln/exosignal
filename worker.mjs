import {predict} from './engine.mjs';
let model;
self.onmessage=async e=>{try{if(!model){const r=await fetch('./model.json');if(!r.ok)throw Error('Model could not be loaded.');model=await r.json();}self.postMessage({id:e.data.id,score:predict(e.data.flux,model)});}catch(err){self.postMessage({id:e.data.id,error:err.message});}};
