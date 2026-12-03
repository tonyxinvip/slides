(() => {
  'use strict';
  const section=document.querySelector('.slide-reader');
  if(!section)return;
  const count=Number(section.dataset.count), stride=Number(section.dataset.stride);
  const picture=section.querySelector('.screen img'), status=section.querySelector('.read-status'), select=section.querySelector('select');
  const prev=section.querySelector('[data-prev]'), next=section.querySelector('[data-next]'), zoom=section.querySelector('[data-zoom]');
  const modal=section.querySelector('dialog'), zoomImg=modal.querySelector('img');
  const screen=section.querySelector('.screen'), cache=new Map(), inflight=new Map();
  let active=0, pointer=null;
  for(let i=1;i<=count;i++)select.add(new Option('第 '+i+' / '+count+' 页',i));
  window.__haiyangSlides = (base,images) => {images.forEach((url,i)=>cache.set(base+i,url));};
  const batch=i=>Math.floor((i-1)/stride);
  function loadBatch(group){
    if(group<0||group>batch(count))return Promise.resolve();
    if(inflight.has(group))return inflight.get(group);
    const promise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='./data-'+String(group+1).padStart(2,'0')+'.js';
      script.onload=()=>resolve();
      script.onerror=()=>{script.remove();inflight.delete(group);reject(new Error('Slides could not be loaded'));};
      document.head.append(script);
    });
    inflight.set(group,promise);
    return promise;
  }
  function fromHash(){return Number((location.hash.match(/^#slide=(\d+)$/)||[])[1])||1;}
  async function show(index,updateHash){
    const i=Math.max(1,Math.min(count,index));active=i;
    select.value=String(i);prev.disabled=i===1;next.disabled=i===count;zoom.disabled=true;
    status.textContent='正在载入第 '+i+' 页…';status.hidden=false;
    picture.removeAttribute('src');
    if(updateHash)history.replaceState(null,'','#slide='+i);
    try{
      await loadBatch(batch(i));
      if(active!==i)return;
      const src=cache.get(i);if(!src)throw new Error('Missing slide');
      picture.alt='《'+section.dataset.title+'》第 '+i+' 页，共 '+count+' 页';
      picture.src=src;
      if(modal.open){zoomImg.src=src;zoomImg.alt=picture.alt;}
      if(picture.decode)await picture.decode();
      if(active!==i)return;
      status.hidden=true;zoom.disabled=false;
      if(i%stride>=stride-2&&i<count)loadBatch(batch(i)+1).catch(()=>{});
    }catch(err){
      if(active!==i)return;
      status.textContent='第 '+i+' 页未能载入。可点击这里重试。';status.hidden=false;
    }
  }
  status.addEventListener('click',()=>show(active,false));
  prev.onclick=()=>show(active-1,true);next.onclick=()=>show(active+1,true);
  select.onchange=()=>show(Number(select.value),true);
  zoom.onclick=()=>{if(modal.showModal){zoomImg.src=picture.src;zoomImg.alt=picture.alt;modal.showModal();}};
  modal.querySelector('button').onclick=()=>modal.close();
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(active+(e.key==='ArrowRight'?1:-1),true);}
  });
  screen.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;pointer={x:e.clientX,y:e.clientY,id:e.pointerId};});
  screen.addEventListener('pointercancel',()=>{pointer=null;});
  screen.addEventListener('pointerup',e=>{if(!pointer||pointer.id!==e.pointerId)return;const x=e.clientX-pointer.x,y=e.clientY-pointer.y;pointer=null;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4)show(active+(x<0?1:-1),true);});
  window.addEventListener('hashchange',()=>show(fromHash(),false));
  show(fromHash(),false);
})();
