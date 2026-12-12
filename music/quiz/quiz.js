(() => {
  "use strict";
  const {composers, tracks, ratings} = window.listeningLibrary;
  const $ = id => document.getElementById(id);
  const audio = $("audio"), sample = $("audition"), modal = $("modal");
  const letters = "ABCDE";
  const icons = {
    play: '<path fill="currentColor" stroke="none" d="M6 3.9c0-1.1 1.1-1.6 2-1l13 8.1a1.17 1.17 0 0 1 0 2L8 21.1c-.9.6-2 .1-2-1Z"/>',
    pause: '<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
    replay: '<path d="M3 10a9 9 0 1 1 2.5 8.5M3 4v6h6"/>',
    volume:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a5 5 0 0 1 0 8M18.5 4.5a10 10 0 0 1 0 15"/>',
    mute:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6"/>',
    sliders:'<path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
    disc:'<circle cx="12" cy="12" r="9.7"/><circle cx="12" cy="12" r="2.8"/><path d="M5.8 12A6.2 6.2 0 0 1 12 5.8M18.2 12a6.2 6.2 0 0 1-6.2 6.2"/>',
    down:'<path d="M5 9l7 7 7-7"/>',
    skip:'<path d="M4 6l10 6L4 18V6Zm14 0v12"/>',
    arrow:'<path d="M3.5 12h17M14 5.5l6.5 6.5-6.5 6.5"/>',
    back:'<path d="M3.5 12h17M10 5.5 3.5 12l6.5 6.5"/>',
    close:'<path d="M5 5l14 14M5 19 19 5"/>',
    check:'<path d="m4 12 5.5 5.5L20 6.5"/>',
    dash:'<path d="M5 12h14"/>',
    headphones:'<path d="M3 14v-2a9 9 0 1 1 18 0v2M3 13h4v8H5a2 2 0 0 1-2-2Zm18 0h-4v8h2a2 2 0 0 0 2-2Z"/>',
    note:'<path d="M9 17V5l12-3v12M9 9l12-3"/><ellipse cx="5.5" cy="18.5" rx="3.5" ry="2.5"/><ellipse cx="17.5" cy="15.5" rx="3.5" ry="2.5"/>',
    external:'<path d="M5 19 19 5M7 5h12v12"/>'
  };
  const icon = id => '<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+icons[id]+'</svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const link = (url,label) => '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+icon("external")+'</a>';
  const fmt = n => Math.floor(n/60)+":"+String(Math.floor(n%60)).padStart(2,"0");
  const shuffle = list => {
    const result = list.slice();
    for (let i=result.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  };

  const modes = {
    piece: ["Guess the Piece", "Identify the work", "Listen to a 20-second excerpt and identify the piece."],
    piano: ["Piano Challenge", "Solo piano works only", "Listen to a solo piano excerpt and identify the piece."],
    symphony: ["Symphony Challenge", "Identify the work and movement", "Choose the symphony, then the movement. Get both right to score."],
    chamber: ["Chamber Music", "Duos and small ensembles", "Listen to a chamber ensemble and identify the work."]
  };

  const levels={
    easy:{title:"Easy",cue:"Opening bars",text:"Start at the opening of the piece or movement."},
    normal:{title:"Normal",cue:"Familiar themes",text:"Listen for a familiar theme, refrain or solo."},
    hard:{title:"Hard",cue:"Less familiar passages",text:"Recognize a quieter detail, transition or less familiar passage."}
  };
  // Work ratings stay the same across recordings, movements and excerpt levels.
  const ratingLabels=["All ratings","Iconic","Well known","Familiar","Less familiar","Rare"];
  const ratingFor=t=>ratings[t.workId];
  const matchesRating=(t,rating)=>!rating||ratingFor(t)===rating;
  const ratingOptions=(selected=0)=>ratingLabels.map((label,value)=>
    '<option value="'+value+'" '+(selected===value?'selected':'')+'>'+(value?value+' · ':'')+label+'</option>'
  ).join("");
  function workRating(t){
    const n=ratingFor(t);
    const dots=Array.from({length:5},(_,i)=>'<i'+(i<n?' class="filled"':'')+'></i>').join("");
    return '<div class="work-rating" data-rating="'+n+'"><span class="dots" aria-hidden="true">'+dots+'</span>'+
      '<span>Work difficulty <b>'+n+'/5</b> · '+ratingLabels[n]+'</span></div>';
  }
  // Standalone copies store each MP3 separately to avoid parsing the whole
  // audio library as one JavaScript string when the page opens.
  const sourceFor=t=>$("clip-"+t.id)?.textContent||t.file;
  const all=Object.values(tracks);
  const recordings=all.filter(t=>t.level==="easy");
  const variants=new Map();
  for(const t of all){
    if(!variants.has(t.recordingId))variants.set(t.recordingId,[]);
    variants.get(t.recordingId).push(t);
  }
  const forLevel=(t,level)=>variants.get(t.recordingId).find(r=>r.level===level);
  const distinct=list=>Array.from(new Map(list.map(t=>[t.workId,t])).values());
  const works=distinct(recordings);
  const name=k=>esc(composers[k].name);
  const movements=["I","II","III","IV","V"];
  const ordinals=["First","Second","Third","Fourth","Fifth"];
  // Keep the recording browser and the question deck on the same criteria.
  const inMode=(t,mode)=>mode==="piece" || (mode==="symphony" ? !!t.symphony : t.family===mode);
  const group=(mode,level=config.level,rating=config.rating)=>all.filter(t=>t.level===level&&inMode(t,mode)&&matchesRating(t,rating));
  const pool=mode=>mode==="symphony"?group(mode):distinct(shuffle(group(mode)));
  const size=(mode,level,rating=config.rating)=>{
    const available=group(mode,level,rating);
    return mode==="symphony"?available.length:distinct(available).length;
  };
  const historyKey=()=>config.mode+"-"+config.level+"-"+config.rating;
  const setIcon=(node,shape,label)=>{
    node.innerHTML=icon(shape);
    node.title=label;
    node.setAttribute("aria-label",label);
  };
  let config={mode:"piano",level:"easy",rating:0,length:10,auto:false};
  let questions=[], pos=0, finished=false, retry=false, auditionId=null, drawing=0;
  const current=()=>questions[pos];
  const count=()=>questions.filter(q=>q.outcome==="right").length;
  // Remember only excerpts that actually appeared. Opening the chooser never
  // consumes a question. A retry still uses the exact clips that were missed.
  const recentlyHeard=new Map();
  const firstPieces=["CM015","CM330","CM077","CM154"];

  // Spread the composers through the deck even when one catalogue is much larger.
  function balanced(list,key) {
    const groups=new Map();
    for(const t of shuffle(list)){
      if(!groups.has(t[key]))groups.set(t[key],[]);
      groups.get(t[key]).push(t);
    }
    const deck=[];
    while(groups.size){
      for(const k of shuffle(Array.from(groups.keys()))){
        const stack=groups.get(k);
        deck.push(stack.pop());
        if(!stack.length)groups.delete(k);
      }
    }
    return deck;
  }
  function question(t,mode,welcome=false) {
    const trueKey=t.id;
    const eligible=group(mode,t.level);
    const others=distinct(shuffle(eligible.filter(r=>r.workId!==t.workId)));
    const similar=others.filter(r=>r.family===t.family);
    const distractors=balanced(similar.length>=3?similar:others,"composer").slice(0,3).map(r=>r.id);
    // A small filtered pool can still supply a question. Fill only missing
    // choices from the nearest ratings within the same mode and excerpt level.
    if(distractors.length<3){
      const used=new Set([t.workId,...distractors.map(id=>tracks[id].workId)]);
      const extra=distinct(shuffle(group(mode,t.level,0).filter(r=>!used.has(r.workId))));
      extra.sort((a,b)=>Math.abs(ratingFor(a)-ratingFor(t))-Math.abs(ratingFor(b)-ratingFor(t)));
      distractors.push(...extra.slice(0,3-distractors.length).map(r=>r.id));
    }
    const demo=welcome?firstPieces.map(id=>eligible.find(r=>r.recordingId===id)?.id):null;
    const choices=demo?.every(Boolean)&&demo.includes(trueKey)?demo:shuffle([trueKey,...distractors]);
    return {t,mode,trueKey,choices,chosen:null,part:null,outcome:null};
  }
  function startRound(welcome=false,mistakes=null) {
    const last=current()?.t.workId;
    retry=!!mistakes;
    if(retry)questions=shuffle(mistakes).map(q=>question(q.t,q.mode));
    else {
      const mode=config.mode;
      const candidates=pool(mode);
      const by=mode==="symphony"?"workId":"composer";
      const identity=t=>mode==="symphony"?t.id:t.workId;
      const seen=recentlyHeard.get(historyKey())||new Set();
      const fresh=candidates.filter(t=>!seen.has(identity(t)));
      const deck=balanced(fresh,by);
      if(deck.length<config.length){
        deck.push(...balanced(candidates.filter(t=>seen.has(identity(t))),by));
        seen.clear();
      }
      recentlyHeard.set(historyKey(),seen);
      if(welcome){
        const index=deck.findIndex(t=>t.workId==="CM077");
        if(index!==-1)deck.splice(index,1);
        deck.unshift(forLevel(tracks.CM077,config.level));
        const repeat=deck.findIndex((t,i)=>i>0&&t.composer==="CM077");
        if(repeat>0)deck.push(...deck.splice(repeat,1));
      } else if(deck.length>1&&deck[0].workId===last) [deck[0],deck[1]]=[deck[1],deck[0]];
      questions=deck.slice(0,config.length).map((t,i)=>question(t,mode,welcome&&i===0));
    }
    pos=0;
    finished=false;
    showTrack(!welcome);
  }
  function showTrack(focus) {
    audio.pause();
    stopSample();
    $("error").hidden=true;
    const t=current().t;
    if(!retry)recentlyHeard.get(historyKey()).add(config.mode==="symphony"?t.id:t.workId);
    audio.src=sourceFor(t);
    audio.load();
    $("seek").max=t.duration;
    $("length").textContent=fmt(t.duration);
    const step = matchMedia("(max-width: 40rem)").matches ? 2 : 1;
    const bars=t.peaks.filter((_,i)=>i%step===0).map((p,i)=>{
      const h=3+Math.round(Math.pow(p,.86)*59);
      return '<rect x="'+(i*5*step)+'" y="'+(32-h/2)+'" width="'+(step*2.85)+'" height="'+h+'" rx="1.35"/>';
    }).join("");
    $("wave").innerHTML='<svg viewBox="0 0 800 64" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="progress-fill"><stop id="front" stop-color="#70223c" offset="0%"/><stop id="rest" stop-color="#b89091" offset="0%"/></linearGradient></defs><g fill="url(#progress-fill)">'+bars+'</g></svg>';
    updateTime();
    render();
    if(focus) {
      focusQuestion();
      if(config.auto) play();
    }
  }
  function focusQuestion() {
    $("prompt").focus({preventScroll:true});
    const bounds=$("question").getBoundingClientRect();
    if(bounds.top<0 || bounds.top>innerHeight*.62) $("quiz").scrollIntoView({block:"start"});
  }


  const inProgress=()=>!finished&&questions.some(q=>q.chosen||q.outcome);
  function quickLevel(level){
    if(level===config.level)return;
    if(inProgress()||!size(config.mode,level)){settings(false,level);return;}
    const welcome=!config.rating&&!finished&&!retry&&pos===0&&current().t.recordingId==="CM077"&&config.mode==="piano";
    config={...config,level,length:Math.min(config.length,size(config.mode,level))};
    startRound(welcome);
    if(welcome&&config.auto)play();
  }
  function difficultyControl(){
    $("quick-level").innerHTML=Object.entries(levels).map(([id,item])=>
      '<button type="button" data-level="'+id+'" aria-pressed="'+(id===config.level)+'" title="'+item.text+'">'+item.title+'</button>'
    ).join("");
    $("level-cue").textContent=levels[config.level].cue;
  }

  function renderSide() {
    difficultyControl();
    $("round-label").textContent=retry?"Review":"This round";
    const n=questions.length;
    $("mode-picker").innerHTML='<span>'+modes[config.mode][0]+'</span>'+icon("down");
    $("mode-picker").setAttribute("aria-label","Change mode, currently "+modes[config.mode][0]);
    $("progress-text").textContent=finished?"Round complete":"Question "+(pos+1)+" of "+n;
    $("steps").innerHTML=questions.map((q,i)=>'<span class="'+(q.outcome||(i===pos?"now":""))+'"></span>').join("");
    $("steps").classList.toggle("long",n>10);
    $("scoreline").innerHTML='<span>Score</span><strong>'+count()+' <span>/ '+n+'</span></strong>';
    $("settings").innerHTML=icon("sliders")+'<span>Round settings</span>'+(config.rating?'<small title="Work difficulty"> '+config.rating+'/5</small>':'');
    $("recordings").innerHTML=icon("disc")+'<span>Recordings</span><small>'+works.length+' works</small>';
  }
  const second=q=>q.mode==="symphony"&&!!q.chosen;
  const keysFor=q=>second(q)?movements.slice(0,tracks[q.chosen].movementCount):q.choices;
  function render() {
    $("tagline").innerHTML=icon("headphones")+'<span>'+modes[config.mode][2]+'</span>';
    $("back").innerHTML=icon("back")+'Music &amp; Concerts';
    renderSide();
    $("question").hidden=finished;
    $("results").hidden=!finished;
    if(finished){renderResults();return;}
    $("results").replaceChildren();
    const q=current();
    const prompts={piano:"Which piano piece is this?",symphony:second(q)?"Which movement is this?":"Which symphony is this?",chamber:"Which chamber work is this?"};
    $("prompt").textContent=prompts[q.mode]||"Which piece is this?";
    $("skip").innerHTML='Skip'+icon("skip");
    $("skip").hidden=!!q.outcome;
    $("seek").setAttribute("aria-label","Seek within the excerpt");
    setIcon($("replay"),"replay","Replay from the start");
    updatePlay();
    $("stage").hidden=q.mode!=="symphony";
    if(q.mode==="symphony"){
      $("stage").innerHTML=second(q)?'<span>'+(q.outcome?"You chose":"2 of 2 · ")+
        (q.outcome?" ":"")+choiceName(tracks[q.chosen])+'</span>'+
        (q.outcome?'<strong class="'+(q.trueKey===q.chosen?"right":"wrong")+'">'+(q.trueKey===q.chosen?"Correct":"Incorrect")+'</strong>':'<button id="change-work" class="link">Change</button>'):
        '<span>1 of 2 · Choose the work first</span>';
    }
    renderChoices();
    $("keyhelp").hidden=!!q.outcome;
    $("keyhelp").innerHTML='<kbd>Space</kbd> Play or pause <span></span> <kbd>A</kbd> – <kbd>'+letters[keysFor(q).length-1]+'</kbd> Choose an answer';
    $("feedback").hidden=!q.outcome;
    $("feedback").innerHTML=q.outcome?feedback(q):"";
  }
  function portrait(c) {
    const p=c.portrait;
    return '<span class="mat"><span class="portrait"><img alt="" src="'+p.file+'" style="width:'+p.scale*100+'%;transform:translate('+(-p.x*100)+'%,'+(-p.y*100)+'%)"></span></span>';
  }
  const typeset=s=>esc(s).replace(/\b(?:No\.|Op\.|BWV|K\.|D\.?|Hob\.|WoO) [0-9]+/g,'<span class="catalog-id">$&</span>');
  const choiceName=t=>name(t.composer)+' · '+typeset(t.name);
  function renderChoices(){
    const q=current(),part=second(q);
    const pictures=q.mode==="piano"&&q.choices.every(id=>composers[tracks[id].composer].portrait);
    $("options").className=pictures?"pictures":"plain";
    $("options").innerHTML=keysFor(q).map((key,i)=>{
      const text=part?ordinals[i]+' movement':typeset(tracks[key].name);
      const sub=part?key:name(tracks[key].composer);
      const badge=pictures?portrait(composers[tracks[key].composer]):'<span class="initial">'+letters[i]+'</span>';
      const rightKey=part?q.t.symphony:q.trueKey;
      const state=!q.outcome?'':key===rightKey?'right':(part?q.part:q.chosen)===key?'wrong':'dim';
      const verdict=state==="right"?"Correct answer":state==="wrong"?"Your answer, incorrect":"";
      const marker=verdict?'<span class="verdict" aria-label="'+verdict+'">'+icon(state==="right"?"check":"close")+'</span>':pictures?'<kbd>'+letters[i]+'</kbd>':'';
      return '<button class="choice '+state+'" data-index="'+i+'" aria-keyshortcuts="'+letters[i]+'" '+(q.outcome?'disabled':'')+'>'+badge+'<span class="option-text"><span>'+text+'</span>'+(sub?'<span class="dates">'+sub+'</span>':'')+'</span>'+marker+'</button>';
    }).join("");
  }
  function label(q) {return {right:"Correct",wrong:"Incorrect",skip:"Skipped"}[q.outcome];}
  function fullName(t) {
    return typeset(t.title)+(t.movement?' <span class="movement">· '+esc(t.movement)+'</span>':'');
  }
  function credits(t) {
    const credit=[esc(t.performer)];
    if(t.musopen&&!t.performer.includes("Musopen"))credit.push(link("https://musopen.org/","Musopen"));
    if(t.credit&&!t.performer.toLowerCase().includes(t.credit.toLowerCase())){
      const dated=t.credit.match(/^(.+), (\d{4})\.?$/);
      if(dated&&t.performer.startsWith(dated[1]))credit[0]+=", "+dated[2];
      else credit.push(esc(t.credit));
    }
    credit.push(link(t.source,"Recording"),link(t.license,t.licenseName));
    if(t.score)credit.push(link(t.score,"Score"));
    if(t.evidence!==t.source&&t.license!==t.evidence&&t.source.includes("archive.org"))
      credit.push(link(t.evidence,t.evidence.includes("kickstarter")?"Project notes":t.evidence.includes("commons.wikimedia")?"File details":"Album credits"));
    if(t.artistSource)credit.push(link(t.artistSource,"Performer credit"));
    const changes="20-second MP3 excerpt with adjusted volume and fades."+
      (t.phaseCorrected?" One stereo channel was corrected for polarity.":"")+
      (t.highpass?" Low-frequency noise was filtered.":"");
    const usage=t.licenseName.startsWith("CC BY")?" The excerpt is shared under the recording’s "+esc(t.licenseName)+" license.":"";
    const details='<details class="source-info"><summary>Recording details · '+esc(t.workId)+'</summary>'+
      (t.sourceTitle?'<p>'+esc(t.sourceTitle)+'</p>':'')+
      (t.note&&modal.open?'<p>'+esc(t.note)+'</p>':'')+
      '<p>'+changes+usage+'</p></details>';
    return '<p class="credits">'+credit.join('<span> · </span>')+'</p>'+details;
  }
  function compare(t,filterLevel=null){
    const clips=variants.get(t.recordingId).filter(c=>!filterLevel||filterLevel===c.level);
    return '<div class="passages" role="group" aria-label="Listen by difficulty">'+clips.map(c=>
      '<button type="button" data-audio="'+c.id+'" class="variant'+(c.id===t.id&&!modal.open?' current-level':'')+'" aria-label="Play '+levels[c.level].title+' at '+fmt(c.start)+'">'+
      '<span class="transport">'+icon("play")+'</span><span>'+levels[c.level].title+'</span><small>'+fmt(c.start)+'</small></button>'
    ).join("")+'</div>';
  }
  const annotation=t=>(t.note?'<p class="listening-note">'+esc(t.note)+'</p>':"")+
    '<p class="clip-caption">'+(variants.get(t.recordingId).length>1?'Compare passages':'Excerpt')+' <span>· '+levels[t.level].title+' at '+fmt(t.start)+'</span></p>'+compare(t)+credits(t);
  function feedback(q) {
    const t=q.t;
    const details=second(q)&&q.part?' · '+(q.chosen===q.trueKey?"Work ✓":"Work ✗")+' · '+(q.part===t.symphony?"Movement ✓":"Movement ✗"):"";
    return '<div class="response"><div class="outcome '+q.outcome+'">'+icon(q.outcome==="right"?"check":q.outcome==="wrong"?"close":"dash")+label(q)+'</div><button class="primary" id="next">'+(pos===questions.length-1?"See results":"Next question")+icon("arrow")+'</button></div>'+
      (details?'<p class="parts">Your answers'+details+'</p>':"")+'<h3>'+name(t.composer)+' <span>—</span> '+fullName(t)+'</h3>'+workRating(t)+annotation(t);
  }
  function answer(index){
    const q=current();
    if(finished||q.outcome||index>=keysFor(q).length)return;
    if(index===-1)q.outcome="skip";
    else {
      if(second(q))q.part=movements[index];
      else q.chosen=q.choices[index];
      if(q.mode==="symphony"&&!q.part){render();focusQuestion();return;}
      q.outcome=q.chosen===q.trueKey&&(q.mode!=="symphony"||q.part===q.t.symphony)?"right":"wrong";
    }
    render();
    $("next").focus({preventScroll:true});
    revealFeedback();
  }
  function revealFeedback() {
    const r=$("feedback").getBoundingClientRect();
    if (r.bottom>innerHeight-12) $("feedback").scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  function next(){
    if(finished||!current().outcome)return;
    if(pos+1<questions.length){pos++;showTrack(true);return;}
    audio.pause();
    stopSample();
    finished=true;
    render();
    $("result-title").focus({preventScroll:true});
    $("quiz").scrollIntoView({block:"start"});
  }

  function renderResults(){
    const n=questions.length,correct=count(),skips=questions.filter(q=>q.outcome==="skip").length;
    $("feedback").replaceChildren();
    $("results").innerHTML='<h2 id="result-title" tabindex="-1">Your results</h2><p class="summary">'+correct+' correct · '+(n-correct-skips)+' incorrect · '+skips+' skipped</p>'+
      '<div class="actions"><button class="primary" id="again">'+icon("replay")+'New round</button>'+(n>correct?'<button id="retry" class="secondary">Retry missed questions</button>':'')+'</div>'+
      questions.map((q,i)=>{
        const choice=!q.chosen?"":choiceName(tracks[q.chosen])+(q.part?' · '+q.part:"");
        return '<div class="review entry">'+auditionButton(q.t)+'<div><small class="'+q.outcome+'">'+(i+1)+' · '+label(q)+'</small><h3>'+name(q.t.composer)+' — '+fullName(q.t)+'</h3>'+workRating(q.t)+
          (q.outcome==="wrong"?'<p>You chose '+choice+'.</p>':"")+
          '<details><summary>Compare passages and recording details</summary>'+annotation(q.t)+'</details></div></div>';
      }).join("");
  }
  function openDialog(title,kind) {
    audio.pause();stopSample();
    $("modal-heading").textContent=title;
    setIcon($("close"),"close","Close");
    $("modal-content").replaceChildren();
    modal.className=kind;
    modal.showModal();
    modal.scrollTop=0;
  }

  function settings(chooseMode,proposed=config.level,draft=null){
    openDialog(chooseMode?"Choose a mode":"Round settings",chooseMode?"chooser":"preferences");
    const cards=Object.entries(modes).map(([id,m])=>
      '<label><input type="radio" name="mode" value="'+id+'" '+(config.mode===id?"checked":"")+'><span class="mode-body"><strong>'+m[0]+'</strong><small>'+m[1]+'</small><i>'+icon("check")+'</i></span></label>'
    ).join("");
    const levelsHTML=Object.entries(levels).map(([id,l])=>
      '<label><input type="radio" name="level" value="'+id+'" '+(proposed===id?"checked":"")+'><span>'+l.title+'</span></label>'
    ).join("");
    $("modal-content").innerHTML='<form id="setup">'+(chooseMode?
      '<div class="mode-grid" role="radiogroup" aria-label="Quiz mode">'+cards+'</div>':
      '<button class="link" type="button" id="switch-mode">'+modes[config.mode][0]+' '+icon("down")+'</button>')+
      '<div class="rating-control"><label for="round-rating">Work difficulty</label>'+
      '<select id="round-rating" name="rating" aria-describedby="rating-key">'+ratingOptions(draft?.rating??config.rating)+'</select>'+
      '<span id="rating-key">1 = most popular · 5 = rarest</span></div>'+
      '<div class="round-controls"><fieldset><legend>Excerpt level</legend><div class="segmented" id="difficulties">'+levelsHTML+'</div></fieldset>'+
      '<fieldset><legend>Questions per round</legend><div class="segmented" id="sizes"></div></fieldset></div>'+
      '<p id="description" aria-live="polite"></p>'+
      '<label class="auto"><input type="checkbox" name="auto" '+((draft?.auto??config.auto)?"checked":"")+'><span>Play each new excerpt automatically</span></label>'+
      '<p class="warning" hidden>Starting a new round will clear this score.</p>'+
      '<div class="actions"><button class="primary" type="submit" id="apply"></button><button type="button" id="cancel" class="link">Cancel</button></div></form>';
    const form=$("setup");
    const mode=()=>form.elements.mode?.value||config.mode;
    const level=()=>form.elements.level.value;
    const rating=()=>Number(form.elements.rating.value);
    const roundLength=()=>Number(form.elements.lengthChoice?.value)||draft?.length||config.length;
    const reset=()=>chooseMode||finished||level()!==config.level||rating()!==config.rating||roundLength()!==config.length;
    function updateSubmit(){
      $("apply").innerHTML=reset()?"Start new round"+icon("arrow"):"Save settings";
      form.querySelector(".warning").hidden=!reset()||!inProgress();
    }
    function updateSizes(){
      const id=mode(),active=level(),available=group(id,active,rating()),n=size(id,active,rating());
      const workCount=distinct(available).length;
      for(const o of form.elements.rating.options){
        o.disabled=!size(id,active,Number(o.value));
      }
      $("apply").disabled=!n;
      $("sizes").closest("fieldset").hidden=!n;
      if(!n){
        $("description").textContent="No works match this rating and excerpt level. Choose a different rating or level.";
        updateSubmit();
        return;
      }
      const max=Math.min(20,n);
      const amounts=[...new Set([5,10,max])].filter(v=>v<=n);
      const saved=roundLength();
      const selected=amounts.includes(saved)?saved:saved>=11?max:Math.min(10,max);
      $("sizes").innerHTML=amounts.map(amount=>'<label><input name="lengthChoice" type="radio" value="'+amount+'" '+(amount===selected?"checked":"")+'><span>'+(amount===n&&n>1?"All ":"")+amount+'</span></label>').join("");
      const totals=id==="symphony"?workCount+(workCount===1?" symphony":" symphonies")+" · "+n+(n===1?" movement":" movements"):
        n+(id==="piano"?" solo piano":"")+(n===1?" work":" works");
      $("description").innerHTML='<strong>'+totals+'</strong><span> · </span>'+levels[active].text+
        (workCount<4?' Answer choices also include nearby ratings.':'');
      updateSubmit();
    }
    updateSizes();
    if(!chooseMode)$("switch-mode").onclick=()=>settings(true,level(),{length:roundLength(),rating:rating(),auto:form.elements.auto.checked});
    form.onchange=e=>{
      if(["mode","level","rating"].includes(e.target.name))updateSizes();
      else updateSubmit();
    };
    $("cancel").onclick=()=>modal.close();
    form.onsubmit=e=>{
      e.preventDefault();
      if($("apply").disabled)return;
      const fresh=reset();
      const oldAuto=config.auto;
      config={mode:mode(),level:level(),rating:rating(),length:roundLength(),auto:form.elements.auto.checked};
      modal.close();
      if(fresh)startRound();
      else if(config.auto&&!oldAuto&&!current().outcome)play();
    };
  }

  function library() {
    openDialog("Recordings","catalogue");
    const info=works.length+' works · '+Object.keys(composers).length+' composers · '+all.length+' excerpts';
    const art=Object.values(composers).filter(c=>c.portrait).map(c=>'<li>'+link(c.portrait.page,c.name)+' · '+esc(c.portrait.artist)+'</li>').join("");
    const sorted=recordings.slice().sort((a,b)=>{
      const order=t=>composers[t.composer].name.split(" ").at(-1)+" "+t.title+" "+t.movement;
      return order(a).localeCompare(order(b),"en",{numeric:true})||a.start-b.start;
    });
    const normalize=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
    const search=sorted.map(t=>normalize([t.workId,composers[t.composer].name,t.name,t.title,t.movement,t.performer,t.credit,t.licenseName,t.family].join(" ")));
    $("modal-content").innerHTML='<p class="intro-note">'+info+'</p>'+
      '<details class="art"><summary>How the ratings and excerpts work</summary>'+
      '<p>Work difficulty estimates how widely listeners know the music. The scale runs from 1 (iconic) to 5 (rare). A work keeps its rating across all movements and excerpts.</p>'+
      '<p>These editorial ratings draw on repertoire knowledge. Where available, we also consulted the '+
      link("https://www.classicfm.com/radio/hall-of-fame/karl-jenkins-armed-man-number-one/","2026 Classic FM listener poll")+', '+
      link("https://github.com/nyphilarchive/PerformanceHistory","New York Philharmonic programs")+' and '+
      link("https://imslp.org/","IMSLP")+' score page visits. These sources reflect different audiences. Ratings may vary with listening experience.</p>'+
      '<p>Excerpt level controls where the music begins. Easy starts at the opening of the recorded movement or selection, after any lead-in silence. Normal features a recognizable theme, refrain or solo. Hard explores less familiar passages. Difficulty is an editorial judgment. Some recordings only have one or two suitable excerpts.</p>'+
      '<p>Each 20-second clip loads on demand. Times refer to the linked recording. Each entry lists its source and license. CC BY and CC BY-SA excerpts retain the license shown for the recording.</p><p>Public domain portraits from Wikimedia Commons</p><ul>'+art+'</ul></details>'+
      '<div class="find"><input id="search" type="search" placeholder="Composer, work or ID" aria-label="Search recordings"></div>'+
      '<div class="library-filter"><select id="filter-mode" aria-label="Repertoire"><option value="piece">All works</option><option value="piano">Solo piano</option><option value="symphony">Symphonies</option><option value="chamber">Chamber music</option></select>'+
      '<select id="filter-level" aria-label="Excerpt level"><option value="">All excerpts</option><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option></select>'+
      '<select id="filter-rating" aria-label="Work difficulty">'+ratingOptions()+'</select><span id="matches" aria-live="polite"></span></div><div id="entries"></div>';
    function filter(){
      stopSample();
      const terms=$("search").value.replace(/\b(BWV|WoO|HWV|Op|K|D|No)\.?\s+(?=\d)/gi,"$1");
      const words=terms.split(/\s+/).map(normalize).filter(Boolean);
      const level=$("filter-level").value,mode=$("filter-mode").value;
      const rating=Number($("filter-rating").value);
      const list=sorted.filter((t,i)=>inMode(t,mode)&&matchesRating(t,rating)&&(!level||forLevel(t,level))&&words.every(word=>search[i].includes(word)));
      const n=list.reduce((sum,t)=>sum+(level?1:variants.get(t.id).length),0);
      const workCount=distinct(list).length;
      $("matches").textContent=workCount+" work"+(workCount===1?"":"s")+" · "+n+" excerpt"+(n===1?"":"s");
      $("matches").hidden=!rating&&!level&&mode==="piece"&&!words.length;
      $("entries").innerHTML=list.map(t=>'<div class="entry"><div><h3>'+name(t.composer)+' — '+fullName(t)+'</h3>'+workRating(t)+compare(t,level)+credits(t)+'</div></div>').join("")||'<p class="intro-note">No matches. Try another search or change the filters.</p>';
    }
    $("search").oninput=filter;
    $("filter-rating").onchange=filter;
    $("filter-mode").onchange=filter;
    $("filter-level").onchange=filter;
    filter();
  }
  function auditionButton(t){
    return '<button type="button" class="mini" data-audio="'+t.id+'" aria-label="Play '+esc(t.name)+'">'+icon("play")+'</button>';
  }

  function updateSamples(){
    const selector='button[data-playing]'+(auditionId?',button[data-audio="'+auditionId+'"]':'');
    document.querySelectorAll(selector).forEach(b=>{
      const t=tracks[b.dataset.audio];
      const active=auditionId===t.id&&!sample.paused;
      b.toggleAttribute("data-playing",active);
      const glyph=active?"pause":"play";
      const label=(active?"Pause ":"Play ")+t.name+" · "+levels[t.level].title+" at "+fmt(t.start);
      if(b.classList.contains("variant")){
        b.querySelector(".transport").innerHTML=icon(glyph);
        b.setAttribute("aria-label",label);
      }else setIcon(b,glyph,label);
    });
  }
  function stopSample(){
    sample.pause();
    auditionId=null;
    updateSamples();
  }
  function audition(id){
    audio.pause();
    if(auditionId===id&&!sample.paused){sample.pause();return;}
    if(auditionId!==id){sample.src=sourceFor(tracks[id]);auditionId=id;}
    sample.muted=false;
    sample.play().catch(()=>{ if(sample.error) stopSample(); });
  }
  function updatePlay(){
    setIcon($("play"),audio.paused?"play":"pause",audio.paused?"Play excerpt":"Pause");
    setIcon($("volume"),audio.muted?"mute":"volume",audio.muted?"Unmute":"Mute");
    $("play").setAttribute("aria-keyshortcuts","Space");
  }
  function updateTime(){
    if(!current())return;
    const length=current().t.duration;
    const t=audio.ended?length:Math.min(length,audio.currentTime||0);
    $("elapsed").textContent=fmt(t);
    $("seek").value=t;
    $("seek").setAttribute("aria-valuetext",fmt(t)+" / "+fmt(length));
    for(const edge of ["front","rest"]) $(edge).setAttribute("offset",t/length);
  }
  function tick() {
    updateTime();
    if(!audio.paused)drawing=requestAnimationFrame(tick);
  }
  function play(){
    stopSample();
    if(audio.ended)audio.currentTime=0;
    if(audio.error)audio.load();
    $("error").hidden=true;
    audio.play().catch(e=>{
      if(e.name!=="AbortError"){
        $("error").hidden=false;
        $("error").textContent="Audio unavailable. Press play to retry, or skip this question.";
      }
    });
  }
  function toggle(){ if(audio.paused) play(); else audio.pause(); }
  for(const event of ["play","pause","ended","volumechange"]) audio.addEventListener(event,updatePlay);
  for(const event of ["play","pause","seeked","ended"]) audio.addEventListener(event,()=>{cancelAnimationFrame(drawing);tick();});
  for(const event of ["play","pause","ended"])sample.addEventListener(event,updateSamples);
  $("seek").oninput=e=>{audio.currentTime=+e.target.value;updateTime();};
  $("play").onclick=toggle;
  $("volume").onclick=()=>{audio.muted=!audio.muted;};
  $("replay").onclick=()=>{audio.currentTime=0;play();};
  $("skip").onclick=()=>answer(-1);
  $("options").onclick=e=>{const b=e.target.closest(".choice");if(b)answer(+b.dataset.index);};
  $("settings").onclick=()=>settings(false);
  $("mode-picker").onclick=()=>settings(true);
  $("recordings").onclick=library;
  $("close").onclick=()=>modal.close();
  modal.addEventListener("cancel",stopSample);
  modal.addEventListener("close",()=>{stopSample();if(!modal.open)$("modal-content").replaceChildren();});
  modal.onclick=e=>{if(e.target===modal) {
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  }};
  document.addEventListener("click",e=>{
    const target=e.target.closest("button");
    if(!target)return;
    if(target.dataset.level)quickLevel(target.dataset.level);
    if(target.dataset.audio)audition(target.dataset.audio);
    if(target.id==="change-work"){current().chosen=null;render();focusQuestion();}
    if(target.id==="next")next();
    if(target.id==="again")startRound();
    if(target.id==="retry")startRound(false,questions.filter(q=>q.outcome!=="right"));
  });
  document.addEventListener("keydown",e=>{
    if(modal.open || finished || e.altKey || e.metaKey || e.ctrlKey || e.repeat || document.querySelector('.nav-toggle[aria-expanded="true"]'))return;
    if(e.code==="Space" && (!e.target.closest("a,button")||e.target.closest("#play,#next,.choice,#replay"))){
      e.preventDefault();toggle();return;
    }
    if(e.key==="Enter" && current().outcome && !e.target.closest("a,button,input")) { e.preventDefault();next();return; }
    const n=letters.indexOf(e.key.toUpperCase());
    if(n>=0&&!current().outcome){e.preventDefault();answer(n);}
  });
  startRound(true);
})();
