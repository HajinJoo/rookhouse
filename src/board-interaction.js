import {clonePieceVisual,trailColor} from './board-feedback.js';

function rippleOrigin(square,event){
  if(!square)return {x:50,y:50};
  const rect=square.getBoundingClientRect();
  if(!rect.width||!rect.height||!event?.detail&&event?.type==='click')return {x:50,y:50};
  const clamp=n=>Math.max(0,Math.min(100,n));
  return {x:clamp((event.clientX-rect.left)/rect.width*100),y:clamp((event.clientY-rect.top)/rect.height*100)};
}
export function setSelectionOrigin(square,event){
  if(!square)return;
  const {x,y}=rippleOrigin(square,event);
  square.style.setProperty('--selection-x',x+'%');
  square.style.setProperty('--selection-y',y+'%');
}
export function flashInvalidDrop(square,event){
  if(!square)return;
  square.querySelector('.board-invalid-ripple')?.remove();
  const {x,y}=rippleOrigin(square,event);
  const ripple=document.createElement('i');
  ripple.className='board-invalid-ripple';
  ripple.setAttribute('aria-hidden','true');
  ripple.style.setProperty('--selection-x',x+'%');
  ripple.style.setProperty('--selection-y',y+'%');
  square.append(ripple);
  setTimeout(()=>ripple.remove(),340);
}

// A pointer-controlled visual, not a browser image drag or a data-transfer operation.
// Taps remain ordinary clicks; a small movement threshold distinguishes a drag.
export function installPieceDrag(root,{context,resolve,onInvalid,animate,targets}){
  let active=null,swallowClick=false,returning=null;
  const transformAt=(x,y,scale=1)=>`translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale})`;
  function showHints(drag){
    const {board,kind}=drag;
    drag.hints=[];
    for(const to of new Set(targets(drag))){
      const cell=board.querySelector(kind==='custom'?`[data-custom-square="${to}"]`:`button[data-square="${to}"]`);
      if(!cell)continue;
      const occupied=cell.querySelector('.custom-piece')||board.querySelector(`[data-piece="${to}"]`);
      const hint=document.createElement('i');
      hint.className='drag-hint'+(occupied?' occupied':'');
      hint.setAttribute('aria-hidden','true');
      cell.append(hint);
      drag.hints.push(hint);
    }
  }
  function clearHints(drag){
    drag.marker?.remove();
    drag.hints?.forEach(hint=>hint.remove());
    drag.board.classList.remove('is-piece-dragging');
  }
  function clean(drag){
    if(!drag)return;
    drag.ghost?.remove();
    clearTimeout(drag.trailTimer);
    drag.trail?.remove();
    drag.source.classList.remove('board-drag-source');
    clearHints(drag);
  }
  function clearReturning(){
    if(!returning)return;
    const previous=returning;returning=null;
    previous.returnAnimation?.cancel();
    clean(previous);
  }
  function stop(){
    if(!active)return;
    const drag=active;active=null;
    try{if(drag.board.hasPointerCapture(drag.id))drag.board.releasePointerCapture(drag.id);}catch{}
    clean(drag);
  }
  function place(drag,event){
    const dx=event.clientX-(drag.lastX??drag.x),dy=event.clientY-(drag.lastY??drag.y);
    const x=event.clientX,y=event.clientY-drag.lift;
    drag.ghost.style.transform=transformAt(x,y,drag.scale);
    if(drag.marker)drag.marker.style.transform=transformAt(event.clientX,event.clientY);
    if(drag.trail&&Math.hypot(dx,dy)>1.5){
      Object.assign(drag.trail.style,{
        transform:`translate3d(${x}px,${y}px,0) translateX(-100%) rotate(${Math.atan2(dy,dx)}rad)`,opacity:'.38'
      });
      clearTimeout(drag.trailTimer);
      drag.trailTimer=setTimeout(()=>{if(drag.trail)drag.trail.style.opacity='0';},70);
    }
    drag.lastX=event.clientX;drag.lastY=event.clientY;
  }
  root.addEventListener('dragstart',event=>{
    if(event.target.closest('[data-piece],.custom-piece,.iso-piece-control'))event.preventDefault();
  });
  root.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.isPrimary===false)return;
    swallowClick=false;
    clearReturning();
    stop();
    const ctx=context(event);
    if(!ctx)return;
    active={...ctx,id:event.pointerId,x:event.clientX,y:event.clientY,started:false};
  },true);
  window.addEventListener('pointermove',event=>{
    const drag=active;
    if(!drag||drag.id!==event.pointerId)return;
    if(!drag.board.isConnected||!drag.source.isConnected){stop();return;}
    if(!drag.started){
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<(event.pointerType==='touch'?7:5))return;
      drag.started=true;
      const rect=drag.source.getBoundingClientRect();
      drag.ghost=clonePieceVisual(drag.source,rect);
      drag.ghost.classList.add('board-drag-ghost');
      // Keep the hit test under the finger, with the artwork clear of it.
      const touch=event.pointerType==='touch';
      drag.lift=touch?Math.min(72,rect.width*1.18):0;
      drag.scale=touch?1.28:1;
      if(touch){
        drag.marker=document.createElement('i');
        drag.marker.className='board-touch-marker';
        drag.marker.setAttribute('aria-hidden','true');
        drag.marker.style.width=Math.min(128,rect.width*2.1)+'px';
        document.body.append(drag.marker);
      }
      showHints(drag);
      if(animate()){
        if(touch){
          // Animate only the lift. Pointer movement itself stays instantaneous.
          drag.ghost.animate([
            {translate:`0 ${drag.lift}px`,scale:1/drag.scale},
            {translate:'0 0',scale:1}
          ],{duration:80,easing:'cubic-bezier(.15,.7,.3,1)'});
        }
        drag.trail=document.createElement('i');
        drag.trail.className='board-move-trail board-drag-trail';
        drag.trail.setAttribute('aria-hidden','true');
        const width=Math.min(54,rect.width*.66);
        drag.trail.style.width=width+'px';
        drag.trail.style.height=Math.max(3,Math.min(5,width*.09))+'px';
        drag.trail.style.setProperty('--trail-color',trailColor(drag.source));
        document.body.append(drag.trail);
      }
      document.body.append(drag.ghost);
      drag.source.classList.add('board-drag-source');
      drag.board.classList.add('is-piece-dragging');
      drag.board.dispatchEvent(new Event('rook-lift',{bubbles:true}));
      try{drag.board.setPointerCapture(drag.id);}catch{}
    }
    event.preventDefault();
    place(drag,event);
  },{capture:true,passive:false});
  window.addEventListener('pointerup',event=>{
    const drag=active;
    if(!drag||drag.id!==event.pointerId)return;
    if(!drag.started){stop();return;}
    event.preventDefault();
    place(drag,event);
    const rect=drag.ghost.getBoundingClientRect();
    const plan=resolve(drag,event);
    active=null;
    swallowClick=true;
    try{if(drag.board.hasPointerCapture(drag.id))drag.board.releasePointerCapture(drag.id);}catch{}
    if(plan?.commit){
      clean(drag);
      plan.commit(rect);
    }else{
      clearHints(drag);
      clearTimeout(drag.trailTimer);drag.trail?.remove();drag.trail=null;
      onInvalid(drag,plan?.square,event);
      if(animate()&&drag.source.isConnected&&drag.ghost.isConnected){
        const target=drag.source.getBoundingClientRect();
        returning=drag;
        drag.returnAnimation=drag.ghost.animate([
          {transform:drag.ghost.style.transform},
          {transform:transformAt(target.left+target.width/2,target.top+target.height/2)}
        ],{duration:115,easing:'cubic-bezier(.2,.8,.25,1)',fill:'forwards'});
        drag.returnAnimation.finished.catch(()=>{}).finally(()=>{
          if(returning===drag){returning=null;clean(drag);}
        });
      }else clean(drag);
    }
  },{capture:true,passive:false});
  root.addEventListener('click',event=>{
    if(!swallowClick||event.detail===0)return;
    swallowClick=false;
    event.preventDefault();event.stopImmediatePropagation();
  },true);
  window.addEventListener('pointercancel',event=>{if(active?.id===event.pointerId){if(active.started)swallowClick=true;stop();}},true);
  window.addEventListener('lostpointercapture',event=>{if(active?.started&&active.id===event.pointerId&&event.target===active.board)stop();},true);
  window.addEventListener('blur',()=>{stop();clearReturning();swallowClick=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();clearReturning();swallowClick=false;}});
  return {
    cancel(){stop();clearReturning();swallowClick=false;},
    reconcile(){if(active&&(!active.board.isConnected||!active.source.isConnected))stop();}
  };
}
