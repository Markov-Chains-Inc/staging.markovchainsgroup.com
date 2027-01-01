const stages=['Note','Sketch','Flow','App'];
const corners = '<span class="corners" aria-hidden="true"></span>';
function stagesArt(config, state, root) {
  const {idea}=config;
  return [paper(idea,root,config.option),draft(idea,root,config.option),diagram(idea,root),'<div data-live>'+phone(config,state,root)+'</div>'];
}
function homeBoard(config,state,root) {
  const {idea}=config;
  return `<section aria-label="Example app from note to working screen" class="home-board">
    <div class="gridfield"><div class="frame strip">${corners}
      <div class="stage-controls" role="group" aria-label="View a stage">${stages.map((s,i)=>`<button data-stage="${i}" type="button" aria-pressed="${config.stage===i}"><small>0${i+1}</small>${s}</button>`).join('')}</div>
      ${stagesArt(config,state,root).map((art,i)=>`<figure class="stage part${i}${i===config.stage?' selected':''}">
        <div class="object">${art}</div>
        <figcaption><span>0${i+1}</span> ${i===3?'Working app':stages[i]}</figcaption>
        ${i<3?'<svg class="join" viewBox="0 0 70 14" fill="none" stroke="currentColor" aria-hidden="true"><path d="M0 7h68" stroke-dasharray="4 4"/><path d="M61 1l7 6-7 6"/></svg>':''}
      </figure>`).join('')}
    </div></div>
    <div class="frame controls"><span class="mono">Example</span>${picker(idea)}
      <a class="primary" data-build href="./anatomy/">Make this app ${icon('arrow')}</a>
    </div></section>`;
}
const stories={
  walk: ['A walk that fits your break', 'You want a walk before lunch. We’d ask how long you can spare and show one route that gets you back in time.', 'Try a different time to redraw the route.', 'Follow the loop'],
  focus: ['A little time to concentrate', 'When you’re ready to work, setting up a timer can become a task in itself. We’d ask just one question.', 'The dial shows the time you set.', 'Stay in control'],
  pack: ['A list that fits the trip', 'Packing for a hike is different from packing for the beach. We’d let the destination narrow down what you need.', 'Your trip sets the contents of the list.', 'Know what’s left']
};
function outcome(config,state,root) {
  const {idea,option}=config;
  const app=ideas[idea];
  let title, caption, scene;
  if(idea==='walk') {
    const places=app.stops[option];
    const n=state.progress;
    scene=state.phase==='done'?'cafe':!n||option===0?'park':'bridge';
    title=state.phase==='done'?'Back in time for lunch':places[n];
    caption=state.phase==='ready'?'Start the walk to follow a sample route.':n===3?
      'You’ve walked '+app.distance[option]+' km and made it back in '+parseInt(app.options[option])+' minutes.':
      'Head for '+places[n+1]+'. '+(app.distance[option]*(3-n)/3).toFixed(1)+' km to go.';
  } else if(idea==='pack') {
    const left=app.lists[option].filter((item,i)=>!state.packed.includes(i));
    scene='bag';
    title=left.length?left.length+' left to pack':state.phase==='done'?'Ready to leave':'Everything’s in';
    caption=state.phase==='done'?'You’ve packed all four items.':!left.length?'Finish packing to close your list.':'Check off the '+left[0].toLowerCase()+' as you put '+(left[0]==='Socks'||left[0]==='Snacks'||left[0]==='Sunglasses'?'them':'it')+' in the bag.';
  } else {
    scene='desk';
    title={ready:'Ready to focus',paused:'On hold',active:'The clock is running',done:'Time for a break'}[state.phase];
    caption={ready:'Start the timer when you’re ready. Try pausing it if you get interrupted.',paused:'Resume the countdown or reset the clock.',active:'You can pause without losing your place. Keep this page open.',done:'Start over for another session.'}[state.phase];
  }
  return `<img src="${root}assets/${scene}.svg" alt=""><h3>${title}</h3><p>${caption}</p>`;
}
function story(config, state, root) {
  const {idea,option}=config;
  const app=ideas[idea], info=stories[idea];
  let display, tag;
  if(idea==='walk') {
    display=walkMap(option);
    tag=app.titles[option]+' · '+app.distance[option]+' km';
  } else if(idea==='focus') {
    display=dial(parseInt(app.options[option])*60000, 3600000);
    tag='Focus · '+app.options[option];
  } else {
    display='<img class="bag" alt="" src="'+root+'assets/bag.svg"><ul>'+app.lists[option].map(item=>'<li>'+item+'</li>').join('')+'</ul>';
    tag=app.options[option]+' · 4 items';
  }
  return `<section class="frame story">
    <div class="limits">
      <h2>${info[0]}</h2><p>${info[1]}</p>
      <h3>${app.prompt}</h3>
      ${choices('option',app.options,option,app.prompt)}
      <p class="hint">${info[2]}</p>
    </div>
    <figure class="preview gridfield ${idea}-preview">${corners}${display}
      <figcaption class="mono" aria-live="polite">Example <b>/</b> ${tag}</figcaption>
    </figure>
  </section>
  <section class="frame sequence">
    <div class="line-heading"><h2>${info[3]}</h2><span class="mono">Example / ${app.name}</span></div>
    <div class="result gridfield">${corners}
      <div class="outcome">${outcome(config,state,root)}</div>
      <div data-live>${phone(config,state,root)}</div>
    </div>
    <p>Change the layout and try a different flow. <a class="text-link" data-build href="./anatomy/">Make this app</a></p>
  </section>`;
}
function builder(config,state,root) {
  const {idea,option,layout,review,stage}=config, app=ideas[idea];
  let decision, visual, text, control, tip;
  if(stage===0) {
    decision=app.prompt;
    text='Start with the note. Pick a version of the idea to build.';
    control=choices('option',app.options,option,decision);
    visual=paper(idea,root,config.option);
    tip=idea==='walk'?app.titles[option]+' · '+app.distance[option]+' km':idea==='focus'?app.options[option]+' of uninterrupted time.':app.lists[option].join(', ')+'.';
  } else if(stage===1) {
    decision='What comes first?';
    text='Pick the layout that puts the most useful detail in sight.';
    control=choices('layout',app.layouts,layout,decision);
    visual='<div class="layout-study">'+draft(idea,root,config.option)+'<div data-live>'+phone(config,state,root)+'</div></div>';
    tip=layout?app.other:app.first;
  } else if(stage===2) {
    decision='Ask for confirmation?';
    text='Decide what happens when someone taps “'+app.action+'”.';
    control=choices('review',['One tap','Review first'],review,decision);
    tip=review?app.review:'One tap will '+(idea==='pack'?'close a complete list.':idea==='walk'?'begin the walk.':'start the clock.');
    visual='<div class="flow-study">'+diagram(idea,root)+'<div class="trail"><span>'+app.action+'</span>'+icon('arrow')+(review?'<span>Confirm</span>'+icon('arrow'):'')+'<span>'+({focus:'Focusing',walk:'Walking',pack:'Packed'}[idea])+'</span></div></div>';
  } else {
    decision='Try your app';
    text=app.help;
    control=`<dl class="decisions">${[app.options[option],app.layouts[layout],review?'Review first':'One tap'].map((v,i)=>`<div><dt>${stages[i]}</dt><dd><button data-step="${i}">${v}</button></dd></div>`).join('')}</dl>`;
    visual='<div data-live>'+phone(config,state,root)+'</div>';
    tip='Edit any choice to try another version.';
  }
  return `<div class="benchbar"><span class="mono">Example</span>${picker(idea)}<button data-restart class="restart">${icon('reset')} Start over</button></div>
    <section class="bench">
      <div class="rail"><div class="steps" role="group" aria-label="Design stages">${stages.map((s,i)=>`<button type="button" aria-pressed="${i===stage}" data-step="${i}"><small>0${i+1}</small>${s}</button>`).join('')}</div>
      <div class="decision"><h2>${decision}</h2><p>${text}</p>${control}<p class="hint">${tip}</p></div>
      <div class="move">${stage?'<button data-step="'+(stage-1)+'">'+icon('back')+'Back</button>':''}
      ${stage<3?'<button class="primary" data-step="'+(stage+1)+'">'+['Sketch the screen','Choose the flow','Try my app'][stage]+icon('arrow')+'</button>':'<button class="primary" data-reset-app>'+icon('reset')+' Reset app</button>'}</div></div>
      <figure class="gridfield build-art step-${stage}">${corners}${visual}<figcaption class="mono">Example / ${app.name} / ${app.options[option]}</figcaption></figure>
    </section>`;
}
