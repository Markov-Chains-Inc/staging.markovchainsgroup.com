(() => {
  const get = selector=>document.querySelector(selector);
  const repeat = (n,render)=>Array.from({length:n},(_,i)=>render(i)).join('');
  if(get('#tap')){
    // One illustrative tap. Each new edge cancels a pending change.
    const edges = [4,6,8,11,12,25,26,28];
    const delay = get('#delay');
    let presses=1, playing=false, release;
    function trace(changes) {
      const line = changes.map((time,i)=>'H'+time*14+'V'+(i%2?84:18)).join('');
      return '<path d="M0 84'+line+'H672"/>';
    }
    function filter() {
      const wait=delay.valueAsNumber;
      const accepted=[];
      edges.forEach((time,i)=>{
        if(time+wait>=(edges[i+1]??Infinity))return;
        if(accepted.length%2===i%2)accepted.push(time+wait);
      });
      presses=Math.ceil(accepted.length/2);
      get('#contacts svg').innerHTML=trace(edges);
      get('#accepted svg').innerHTML=trace(accepted);
      const label=presses===1?'press reaches the player':'presses reach the player';
      get('#events').innerHTML='<strong>'+presses+'</strong> '+label;
      get('#accepted').setAttribute('aria-label',presses+' '+label);
      get('#explain').textContent=presses===0?'The contacts never stay closed long enough. The player misses the tap.':
        presses>1?'A bounce gets through. The same tap can start playback and pause it again.':
        'The filter ignores the bounce and accepts the press. A longer wait delays the response.';
      get('output').textContent=wait+' ms';
      delay.setAttribute('aria-valuetext',wait+' milliseconds');
    }
    delay.addEventListener('input',filter);
    get('#tap').addEventListener('click',()=>{
      if(presses%2)playing=!playing;
      const state = playing?'Playing':'Paused';
      get('#player').textContent=presses===1?state:state+' · '+presses+' presses';
      const art=get('.press-top');
      clearTimeout(release);
      art.classList.add('pressed');
      release=setTimeout(()=>art.classList.remove('pressed'),190);
    });
    filter();
  }

  if(get('#free')){
    let level=4, free=false, steps=0;
    function show(){
      get('#stops').setAttribute('aria-pressed',!free);
      get('#free').setAttribute('aria-pressed',free);
      get('#mode-copy').textContent=free?'The knob keeps turning. Read the level on the separate scale, even at the limit.':'The dial stops at each end. Its painted line can point to a fixed level.';
      get('#down').setAttribute('aria-disabled',!free&&level===0);
      get('#up').setAttribute('aria-disabled',!free&&level===8);
      get('#level').textContent='Level '+level+' of 8';
      get('.pointer').style.visibility=free?'hidden':'visible';
      get('.pointer').setAttribute('transform','translate(400 146) scale(1 .435) rotate('+((level-4)*30-41)+') scale(1 2.299) translate(-400 -146)');
      get('.meter').innerHTML=repeat(8,i=>'<span'+(i<level?' class="lit"':'')+'></span>');
      // A group of marks on the knob shows motion after the level saturates.
      get('.motion').setAttribute('transform','translate(400 147) scale(1 .435) rotate('+steps*30+')');
      get('.motion').style.visibility=free?'visible':'hidden';
    }
    const mark=document.createElementNS('http://www.w3.org/2000/svg','g');
    mark.classList.add('motion');
    mark.innerHTML='<path d="M0 -27V-64M-18 -28L-31 -59M18 -28L31 -59" stroke="currentColor" stroke-width="3"/>';
    get('.pointer').parentNode.append(mark);
    get('#stops').addEventListener('click',()=>{free=false;show();});
    get('#free').addEventListener('click',()=>{free=true;show();});
    for(const dir of [-1,1]){
      get(dir===1?'#up':'#down').addEventListener('click',()=>{
        steps+=dir;
        level=Math.max(0,Math.min(8,level+dir));
        show();
      });
    }
    show();
  }

  if(get('#seek')){
    const input=get('#seek');
    function locate(){
      const value=input.valueAsNumber, step=Number(input.step);
      const count=60/step+1;
      const label=value+(value===1?' second':' seconds');
      get('output').textContent=label;
      input.setAttribute('aria-valuetext',label);
      get('.runner').setAttribute('transform','translate('+((value-30)*4)+' 0)');
      get('.track').innerHTML=repeat(count,i=>'<span'+(i===value/step?' class="lit"':'')+'></span>');
      const scale=480/(count-1);
      get('.ruler svg').innerHTML='<path d="M10 20H490M10 74H490"/>'+
        repeat(count,i=>'<path d="M'+(10+i*scale)+' 10V84"/>')+
        '<path d="M10 75H'+(10+scale)+'" stroke="var(--lime)" stroke-width="10"/>'+
        '<circle cx="'+(10+8*value)+'" cy="20" r="9" fill="var(--lime)" stroke="none"/>';
      get('.ruler').setAttribute('aria-label',count+' positions, handle at '+label);
      get('#distance').textContent=Number((80/(count-1)).toFixed(2))+' mm';
      get('#seconds').textContent='per step of '+step+' seconds';
      get('#precision').textContent=({
        5:'Five positions give your fingers plenty of room, but you can only reach the quarter points and the two ends.',
        13:'A five-second jump makes more of the recording reachable. Try landing at 35 seconds on the slider.',
        21:'Three seconds separate the positions. The sensor needs to distinguish movements only 4 mm apart.'
      })[count];
    }
    input.addEventListener('input',locate);
    const buttons=document.querySelectorAll('[data-steps]');
    for(const button of buttons)button.addEventListener('click',()=>{
      const value=input.valueAsNumber;
      const step=60/(Number(button.dataset.steps)-1);
      input.step=step;
      input.value=Math.round(value/step)*step;
      buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
      locate();
    });
    locate();
  }
  document.querySelectorAll('[data-js]').forEach(el=>el.hidden=false);
})();
