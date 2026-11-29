"use strict";
(() => {
 const $=id=>document.getElementById(id), root=$("app"),dlg=$("dialog"),{escape:E,icon:I}=View;
 const key="datastructure-lab.v1";
 let db={attempts:{},results:{}},storageOK=true;
 try { const stored=JSON.parse(localStorage.getItem(key));if(stored?.attempts&&stored?.results)db=stored; }catch{storageOK=false;}
 let kind=null,task=0,variant="basis",s,activeRef="",tab="messung",focusTask={},block=null,running=false,stop=false;
 let form={},hintLevel=1,dem=null,timer=null,feedback="",modal="",noticeTimer,resultsKind="Array";
 const id=()=>[kind,task,variant].join("/"), rec=()=>db.attempts[id()];
 const btn=(action,label,cl="",more="")=>'<button type="button" data-act="'+action+'" class="'+cl+'" '+more+'>'+label+'</button>';
 const options=(items,selected)=>items.map(x=>'<option value="'+E(x)+'" '+(String(x)===String(selected)?"selected":"")+'>'+E(x)+'</option>').join("");
 const field=(label,control)=>'<label class="field"><span>'+label+'</span>'+control+'</label>';
 const sel=(name,items,value)=>'<select id="'+name+'">'+options(items,value)+'</select>';
 const input=(name,value,list="")=>'<input id="'+name+'" autocomplete="off" value="'+E(value??"")+'" '+(list?'list="'+list+'"':'')+'>';
 const saved=(k,t,v="basis")=>db.results[[k,t,v].join("/")]||[];
 const arrayUI=ArrayWorkspace.create({state:()=>s,getBlock:()=>block,issue,render,canUndo:()=>rec().commands.length>0});
 function initialFor(k,v,r){return Lab.initial(k,v,k==="Array"&&r.arrayVersion!==2);}
 function persist(){try{localStorage.setItem(key,JSON.stringify(db));storageOK=true;}catch{storageOK=false;toast("Speichern auf diesem Gerät ist blockiert. Die Sitzung bleibt geöffnet.");}}
 function toast(msg){$("notice").textContent=msg;$("notice").classList.add("show");clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$("notice").classList.remove("show"),3600);}
 function newRec(){return {...(kind==="Array"?{arrayVersion:2}:{}),commands:[],answer:null,demo:false,hint:0};}
 function replay(){s=initialFor(kind,variant,rec());for(const c of rec().commands)s=Lab.execute(s,c);}
 function load(k,t=0,v="basis"){
   kind=k;task=t;variant=v;focusTask[k]=t;db.attempts[id()]??=newRec();if(kind==="Array"&&!rec().commands.length)rec().arrayVersion=2;arrayUI.reset();replay();activeRef=s.name;form={};block=null;feedback="";render();
 }
 function head(){
   $("top").innerHTML='<div class="top-inner">'+btn("home",'<span class="brand-icon">'+I("lab",25)+'</span>DataStructure <b>Lab</b>',"brand")+
   '<span class="top-line"></span><span class="course">Informatik · Q1</span><nav>'+btn("guide",I("book")+'<span>Kurzanleitung</span>',"top-btn",'aria-label="Kurzanleitung"')+btn("results",I("chart")+'<span>Ergebnisse</span>',"top-btn",'aria-label="Ergebnisse"')+'</nav></div>';
 }
 function home(){
   const cards=Lab.kinds.map(k=>{const count=Lab.tasks.filter((_,t)=>saved(k,t).length).length;
     return '<button data-act="enter" data-k="'+k+'" class="area kind-'+k+'"><div class="area-art">'+View.scheme(k)+'</div><div class="card-txt"><div class="card-title"><h3>'+k+'</h3><span class="card-go" aria-hidden="true">›</span></div><p>'+View.descriptions[k]+'</p><div class="card-progress"><span>'+count+' von 4 gelöst</span><span class="pips">'+[0,1,2,3].map(t=>'<i class="'+(saved(k,t).length?"done":"")+'"></i>').join("")+'</span></div></div></button>';}).join("");
   root.innerHTML='<div class="home"><div class="crumb">'+I("grid",15)+' Laborübersicht</div><section class="hero"><div class="hero-copy"><div class="hero-kicker"><span class="signal"></span> Untersuchung · Spielebibliothek</div><h1>Datenstrukturen<br>im Vergleich<span>.</span></h1><p>Welche Datenstruktur eignet sich für eure Spielebibliothek?<br class="wide"> Erprobt vier Anforderungen und vergleicht den Aufwand.</p><div class="hero-meta"><span>'+I("people",16)+' Partnerarbeit</span><span>'+I("clock",16)+' 15 Minuten</span></div></div>'+View.hero()+'</section><div class="section-head"><div><h2>Expertenbereich wählen</h2><p>Öffnet die Datenstruktur, die ihr als Tandem untersucht.</p></div></div><div class="area-grid">'+cards+'</div><footer>'+I("save",15)+(storageOK?'Euer Fortschritt wird auf diesem Gerät gespeichert.':'Lokale Speicherung ist in diesem Browser eingeschränkt.')+'</footer></div>';
 }
 function opLabel(a){
   return ({lesen:"[i] lesen",schreiben:"[i] schreiben",anzahl:"Anzahl setzen",referenz:"Referenz setzen",push:"push(x)",enqueue:"enqueue(x)",setContent:"setContent(x)",insert:"insert(x)",append:"append(x)"})[a]||a+"()";
 }
 function controls(){
   const d=Lab.obj(s,activeRef),refs=Object.keys(s.refs),nums=Object.keys(s.vars).filter(n=>s.vars[n].type!=="boolean"),bools=Object.keys(s.vars).filter(n=>s.vars[n].type==="boolean");
   const controls=Lab.ops[d.kind].map(a=>btn("op",opLabel(a),"op", 'data-op="'+a+'"')).join("");
   return '<section class="panel control"><div class="panel-head"><h3>'+I("chip")+' Operationen</h3>'+btn("helpers",I("plus",15)+' Hilfsmittel',"small")+'</div><div class="control-body">'+
    (refs.length>1?field("Aktive Struktur",sel("ref",refs,activeRef)):'<div class="ref-label"><span>Aktive Struktur</span><code>'+E(activeRef)+'</code></div>')+
    '<div class="parameters">'+(d.kind==="Array"?field("Index i",input("idx",form.idx??"0","numbers")):"")+field("Parameter x",input("val",form.val??"wert","values"))+'</div><div class="parameters">'+field("Zahl speichern in",sel("outnum",nums,form.outnum??"wert"))+(d.kind!=="Array"?field("Abfrage speichern in",sel("outbool",bools,form.outbool??"test")):"")+'</div>'+
    (d.kind==="Array"&&refs.filter(n=>Lab.obj(s,n).kind==="Array").length>1?field("Quelle für Referenz",sel("source",refs.filter(n=>Lab.obj(s,n).kind==="Array"&&n!==activeRef),form.source)):"")+
    '<div class="ops">'+controls+'</div></div></section>';
 }
 function collect(){for(const n of ["idx","val","outnum","outbool","source"])if($(n))form[n]=$(n).value;}
 function makeOp(a){
   collect();const c={op:a,ref:activeRef},cat=Lab.categories[a];
   if(cat==="read")c.out=form.outnum||"wert";
   if(cat==="query")c.out=form.outbool||"test";
   if(["lesen","schreiben"].includes(a))c.index=form.idx;
   if(["schreiben","anzahl","setContent","insert","append","push","enqueue"].includes(a))c.value=form.val;
   if(a==="referenz"){if(!form.source)throw Error("Legt zuerst ein zweites Array unter Hilfsmittel an.");c.source=form.source;}
   return c;
 }
 function issue(c){
   if(block){if(["neu","variable"].includes(c.op))throw Error("Schließt den Block ab, bevor ihr weitere Hilfsmittel anlegt.");
     Lab.validate(s,c,block.block==="for");block.body.push(c);tab="block";closeDialog();render();return;}
   const next=Lab.execute(s,c);
   const animate=c.ref && ["add","del"].includes(Lab.categories[c.op]) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
   let ghost=null;
   if(animate && Lab.categories[c.op]==="del" && Lab.obj(next,c.ref).cells.length<Lab.obj(s,c.ref).cells.length){
     const node=root.querySelector('[data-structure="'+c.ref+'"] [data-position="'+next.mark.pos+'"] b');
     if(node){const box=node.getBoundingClientRect();ghost=node.cloneNode(true);
       Object.assign(ghost.style,{position:"fixed",pointerEvents:"none",zIndex:"3",left:box.left+"px",top:box.top+"px",width:box.width+"px",height:box.height+"px",display:"grid",placeItems:"center",background:getComputedStyle(node).backgroundColor,color:getComputedStyle(node).color,border:"1px solid currentColor",borderRadius:"4px",fontFamily:"monospace"});
       document.body.append(ghost);}
   }
   rec().commands.push(c);s=next;feedback="";persist();closeDialog();render();
   if(ghost){const dx=c.op==="dequeue"?-24:0;const dy=c.op==="dequeue"?0:-18;
     const anim=ghost.animate([{opacity:.9},{opacity:0,transform:"translate("+dx+"px,"+dy+"px)"}],{duration:240,easing:"ease-out"});anim.onfinish=()=>ghost.remove();}
   if(animate&&Lab.categories[c.op]==="add"){
     const node=root.querySelector('[data-structure="'+c.ref+'"] [data-position="'+s.mark.pos+'"] b');
     node?.animate([{opacity:.2,transform:c.op==="enqueue"?"translateX(18px)":"translateY(-14px)"},{opacity:1,transform:"none"}],{duration:240,easing:"ease-out"});
   }
 }
 function metrics(st){
   if(st.kind==="Array")return arrayUI.metrics(st);
   return '<div class="metrics">'+Object.entries(Lab.labels).map(([k,name])=>'<div><b>'+st.cost[k]+'</b><span>'+name+'</span></div>').join("")+'</div>';
 }
 function codeBox(txt){return '<pre class="code" tabindex="0"><code>'+View.highlight(txt)+'</code></pre>';}
 function blockTools(){return block?'<div class="inline-head"><strong>Block zusammenstellen</strong><span>'+block.body.length+' Anweisungen</span></div><p>Methodenbuttons fügen Anweisungen hinzu. Führt den fertigen Block anschließend aus.</p>'+codeBox(Lab.java(block))+'<div class="actions">'+btn("runblock","Block ausführen","primary")+btn("popblock","Letzte Zeile entfernen","small",block.body.length?"":"disabled")+btn("cancelblock","Verwerfen","small")+'</div>':'<p>Fasst Methodenaufrufe in einem Block zusammen. Die Operationen zählen bei jedem Durchlauf.</p><div class="actions">'+btn("build","Zählschleife (for)","small",'data-b="for"')+btn("build","Bedingte Schleife (while)","small",'data-b="while"')+btn("build","Verzweigung (if)","small",'data-b="if"')+'</div>';}
 function tools(){
   if(kind==="Array")return arrayUI.tools(s,rec().commands,blockTools(),codeBox);
   const buttons=[["messung","Aufwand"],["java","Java-Code"],["block","Schleifen & Bedingungen"]];
   return '<section class="panel bottom"><div class="tabs" role="group" aria-label="Auswertungsansicht">'+buttons.map(([v,label])=>btn("tab",label,tab===v?"selected":"",'data-v="'+v+'" aria-pressed="'+(tab===v)+'"')).join("")+'</div><div class="bottom-body">'+
    (tab==="java"?'<div class="inline-head"><strong>Java · Methodenrumpf</strong>'+btn("copy",I("copy",15)+' Kopieren',"small")+'</div>'+codeBox(Lab.code(s,rec().commands)):
     tab==="block"?blockTools():
     '<div class="inline-head"><strong>'+Lab.total(s)+' Operation'+(Lab.total(s)===1?'':'en')+'</strong>'+btn("rules","Zählregeln","link")+'</div>'+metrics(s))+'</div></section>';
 }
 function work(){
   const other=Object.keys(s.refs).filter(n=>n!==s.name);
   const listVals=[...(kind==='Array'?[]:['wert']),'64','31','18','75','0',...Object.keys(s.vars).filter(n=>s.vars[n].type!=="boolean"),...(block?.block==="for"?["i","i + 1"]:[])];
   root.innerHTML='<div class="workspace kind-'+kind+'"><div class="crumb">'+btn("home",I("grid",15)+' Laborübersicht',"link")+'<span>/</span> '+kind+'</div><div class="work-head"><div><div class="eyebrow">Expertenbereich</div><h1>'+kind+'</h1></div><div class="actions">'+btn("variants","Testfälle","small")+'</div></div><nav class="tasknav" aria-label="Untersuchungsaufgaben">'+Lab.tasks.map((t,i)=>btn("task",'<span class="task-no">'+(saved(kind,i).length?I("check",14):i+1)+'</span>'+t,i===task?"selected":"",'data-t="'+i+'" aria-current="'+(i===task?"step":"false")+'"')).join("")+'</nav>'+
    '<section class="brief"><div><span class="eyebrow">'+(variant==="basis"?'Aufgabe '+(task+1)+' von 4':'Zusatzversuch · '+variantName(variant))+'</span><h2>'+Lessons.titles[task]+'</h2><p>'+Lessons.brief(s,task)+'</p></div>'+btn("hint",I("help",17)+' Hilfe',"small")+'</section>'+
    (kind==="Array"?arrayUI.bench(task):'<div class="bench"><section class="panel data"><div class="panel-head"><h3>'+I("lab")+' Datenbestand</h3><div>'+btn("undo",I("undo",17),"square",'aria-label="Letzte Operation rückgängig" title="Rückgängig" '+(rec().commands.length&&!block?"":"disabled"))+
    btn("reset",I("reset",17),"square",'aria-label="Versuch zurücksetzen" title="Versuch zurücksetzen"')+'</div></div><div class="diagrams">'+[s.name,...other].map(n=>View.diagram(s,n,task)).join("")+'</div><div class="memory">'+Object.entries(s.vars).map(([n,v])=>'<code>'+E(n)+' = <b>'+E(v.value.v)+'</b></code>').join("")+'</div><div class="status" role="status">'+E(s.last)+'</div></section>'+controls()+'</div>')+
    '<section class="checkbar"><div>'+(task===0?'<label>Ist '+Lab.config(variant).target+' vorhanden? <select id="answer"><option value="">Antwort wählen</option><option value="ja" '+(rec().answer===true?"selected":"")+'>Ja</option><option value="nein" '+(rec().answer===false?"selected":"")+'>Nein</option></select></label>':'<strong>Zielzustand prüfen</strong>')+'<div class="feedback" role="status">'+E(feedback)+'</div></div>'+btn("check",I("check",17)+' Ziel prüfen',"primary",block?"disabled":"")+'</section>'+tools()+
    '<datalist id="numbers">'+[...new Set(["0","1","2","3","4","5",...listVals])].map(x=>'<option value="'+E(x)+'">').join("")+'</datalist><datalist id="values">'+[...new Set(listVals)].map(x=>'<option value="'+E(x)+'">').join("")+'</datalist></div>';
 }
 function render(){head();if(kind)work();else home();}
 function closeDialog(){if(dlg.open)dlg.close();clearInterval(timer);timer=null;modal="";}
 function dialog(title,body,tag=""){
   modal=tag;dlg.innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+title+'</h2>'+btn("close",I("close"),"square",'aria-label="Schließen"')+'</div><div class="dialog-body">'+body+'</div>';if(!dlg.open)dlg.showModal();
 }
 function helpForm(){
   const opts=Object.keys(s.vars);
   dialog("Hilfsmittel",'<h3>Hilfsvariable anlegen</h3><div class="parameters">'+field("Name",input("varname","merker"))+field("Typ",sel("vartype",["int","boolean","Integer"],"int"))+field("Startwert",input("varval","0","values"))+'</div>'+btn("addvar","Variable anlegen","small")+
    '<hr><h3>Variable überschreiben</h3><div class="parameters">'+field("Ziel",sel("setname",opts,"wert"))+field("Wert",input("setval","64","values"))+'</div>'+btn("setvar",block?"Zum Block hinzufügen":"Wert zuweisen","small")+
    '<hr><h3>Hilfsstruktur anlegen</h3><div class="parameters">'+field("Struktur",sel("auxkind",Lab.kinds,kind))+field("Name",input("auxname","hilfe"))+'<label class="field" id="capfield" '+(kind==="Array"?"":"hidden")+'><span>Kapazität</span>'+input("cap","6")+'</label></div>'+btn("addaux","Hilfsstruktur anlegen","small"));
 }
 function showHints(){
   const h=Lessons.hints[kind][task];dialog("Hilfen · "+Lab.tasks[task],'<div class="hintsteps">'+[1,2,3,4].map(n=>btn("hintlevel","Stufe "+n,n===hintLevel?"selected":"",'data-n="'+n+'"')).join("")+'</div><h3>'+["Denkanstoß","Strategie","Schrittweise Hilfe","Demonstration"][hintLevel-1]+'</h3><p>'+(h[hintLevel-1]||"Verfolgt einen vollständigen Lösungsweg vom Ausgangszustand. Euer Versuch bleibt beim Ansehen erhalten.")+'</p>'+(hintLevel===4?btn("demo","Demonstration ansehen","primary"):btn("hintlevel","Nächste Hilfestufe","small",'data-n="'+(hintLevel+1)+'"')));
 }
 function startDemo(){dem={s:Lab.initial(kind,variant),steps:Lessons.demo(Lab.initial(kind,variant),task),i:0};demoView();}
 function demoView(){
   const end=dem.i===dem.steps.length;
   dialog("Demonstration · "+Lab.tasks[task],'<div class="inline-head"><b>Schritt '+dem.i+' von '+dem.steps.length+'</b><span>'+Lab.total(dem.s)+' Operationen</span></div><div class="demo-diagrams">'+Object.keys(dem.s.refs).map(n=>View.diagram(dem.s,n,task)).join("")+'</div>'+codeBox(dem.i?Lab.java(dem.steps[dem.i-1]):'// Ausgangszustand')+'<p>'+E(dem.s.last)+'</p><div class="actions">'+(end?'':btn("demostep","Einzelschritt","small")+btn("demoauto",timer?"Pause":"Abspielen","small"))+btn("demoend","Lösungsweg übernehmen","primary")+'</div><p class="meta">Übernehmen ersetzt den aktuellen Versuch und kennzeichnet ihn als Demonstration. Gesicherte Lösungen bleiben erhalten.</p>',"demo");
 }
 function advanceDemo(){if(dem.i<dem.steps.length){dem.s=Lab.execute(dem.s,dem.steps[dem.i++]);}if(dem.i===dem.steps.length){clearInterval(timer);timer=null;}demoView();}
 function rules(){
   if(kind==="Array"){dialog("So zählt das Array-Labor",'<p><b>Datenzugriffe.</b> Jeder gelesene und jeder überschriebene Arrayplatz zählt einzeln. Eine direkte Übertragung zählt einen Lese- und einen Schreibzugriff. Das Auswählen eines Platzes ist kostenlos.</p><p><b>Verwaltung.</b> Eine separate Variablendeklaration oder Zuweisung, ein neues Array, eine Änderung der logischen Anzahl oder ein Referenzwechsel zählen jeweils einmal. Das Speichern einer Leserückgabe zählt zusammen mit dem Lesezugriff einmal, auch bei der ersten Initialisierung einer Variablen.</p><p><b>Speicher.</b> Zusätzliche Variablen und neu reservierte Arrayplätze werden gesondert ausgewiesen. Sie erhöhen die Operationssumme nicht. In Schleifen zählt jeder tatsächlich ausgeführte Zugriff.</p>');return;}
   dialog("So zählt das Labor",'<p>Gezählt werden tatsächlich ausgeführte Aufrufe auf Haupt- und Hilfsstrukturen. Ein Leseaufruf mit Speicherung in einer Variablen zählt einmal. Ein erlaubter, wirkungsloser Aufruf zählt ebenfalls.</p><p>Positionsbefehle umfassen toFirst, toLast und next. isEmpty und hasAccess zählen auch in Bedingungen, einschließlich der letzten Prüfung einer while-Schleife. Reine Zahlenvergleiche und Schleifenzähler sind frei.</p><p>Eigene Variablendeklarationen, Zuweisungen, Referenzwechsel und Änderungen der logischen Anzahl zählen als Verwaltung. Das Anlegen einer Hilfsstruktur zählt einmal.</p><p>Neue Arrayplätze und neue Variablen sind separate Speicherangaben. Die zwei vorgegebenen Variablen sind Grundausstattung. Die Werte beschreiben sichtbare Operationen, interne Laufzeiten und Byteverbrauch werden nicht gemessen.</p>');}
 function build(b){
   const refs=Object.keys(s.refs),choices=["Zahlen vergleichen",...(Object.values(s.vars).some(v=>v.type==="boolean")?["Boolesche Variable"]:[]),...refs.filter(n=>Lab.obj(s,n).kind!=="Array").map(n=>n+".isEmpty()"),...refs.filter(n=>Lab.obj(s,n).kind==="Liste").map(n=>n+".hasAccess()")];
   dialog(b==="for"?"Zählschleife erstellen":b==="while"?"Bedingte Schleife erstellen":"Verzweigung erstellen",(b==="for"?field("Anzahl der Wiederholungen (0–128)",'<input id="times" type="number" min="0" max="128" value="5">')+'<p>Im Block steht i als Zähler bereit, beispielsweise für den Index i + 1.</p>':
    field("Bedingung",sel("condmode",choices,choices[0]))+'<div id="compare" class="parameters">'+field("Linke Seite",input("left",kind==="Array"?(Object.keys(s.vars).find(n=>s.vars[n].type!=="boolean")||"0"):"wert","values"))+field("Vergleich",sel("sign",["==","!=","<","<=",">",">="],"=="))+field("Rechte Seite",input("right","31","values"))+'</div><div id="boolfield" hidden>'+field("Variable",sel("boolname",Object.keys(s.vars).filter(n=>s.vars[n].type==="boolean"),"test"))+'</div><label id="negfield" hidden><input type="checkbox" id="neg"> Bedingung umkehren</label>')+
    '<div class="actions">'+btn("beginblock","Anweisungen auswählen","primary",'data-b="'+b+'"')+'</div>');
 }
 function beginBlock(b){
   let c={block:b,body:[]};
   if(b==="for"){if(!$("times").value.trim())throw Error("Gebt eine Anzahl ein.");c.times=Number($("times").value);}
   else {let m=$("condmode").value;c.cond=m==="Zahlen vergleichen"?{mode:"cmp",left:$("left").value,right:$("right").value,sign:$("sign").value}:m==="Boolesche Variable"?{mode:"bool",left:$("boolname").value,neg:$("neg").checked}:{mode:m.split(".")[1].slice(0,-2),ref:m.split(".")[0],neg:$("neg").checked};}
   Lab.validate(s,c);block=c;tab="block";closeDialog();render();
 }
 async function runBlock(){
   if(!block.body.length)throw Error("Fügt mindestens eine Anweisung hinzu.");
   Lab.validate(s,block);const draft=Lab.clone(s),it=Lab.run(draft,block);let steps=0;running=true;stop=false;
   dialog("Block wird ausgeführt",'<p>Die Hauptstruktur wird nach erfolgreichem Abschluss aktualisiert.</p>'+btn("abort","Ausführung abbrechen","primary"),"running");
   try{
     while(true){await new Promise(r=>setTimeout(r,20));if(stop)throw Error("Ausführung abgebrochen. Der Versuch wurde wiederhergestellt.");
       let done=false;for(let n=0;n<40;n++){if(it.next().done){done=true;break;}if(++steps>3000)throw Error("Ausführungsgrenze erreicht. Prüft die Abbruchbedingung. Der Block wurde zurückgenommen.");}
       if(done)break;}
     s=draft;rec().commands.push(block);block=null;feedback="";persist();
   }finally{running=false;closeDialog();render();}
 }
 function check(){
   const err=Lab.verdict(s,task,rec().answer);feedback=err;
   if(!err){
     const r=rec(),arr=db.results[id()]??=[],item={...(r.arrayVersion?{arrayVersion:r.arrayVersion}:{}),commands:Lab.clone(r.commands),demo:r.demo,hint:r.hint,answer:r.answer};
     if(!arr.some(v=>JSON.stringify(v)===JSON.stringify(item)))arr.push(item);
     feedback="Ziel erreicht · Ergebnis gesichert.";persist();
   }render();
 }
 const variantName=v=>({basis:"Pflichtaufgabe",lang:"Acht Spiele",fehlt:"Erfolglose Suche",reserve:"Zwei freie Arrayplätze"})[v];
 function showResults(){
   const k=resultsKind,variants=["basis","lang","fehlt","reserve"];
   let body=field("Expertenbereich",sel("resultskind",Lab.kinds,k));
   for(let t=0;t<4;t++){
     body+='<section class="result-task"><h3>'+(t+1)+' · '+Lab.tasks[t]+'</h3>';
     let any=false;
     for(const v of variants)for(const [j,r] of saved(k,t,v).entries()){
       any=true;let st=initialFor(k,v,r);for(const c of r.commands)st=Lab.execute(st,c);
       body+='<details><summary>'+variantName(v)+' · Versuch '+(j+1)+' · '+Lab.total(st)+' Operationen</summary><p><strong>'+(!r.demo?(r.hint?'Eigener Versuch mit Hilfe (Stufe '+r.hint+')':'Selbstständig entwickelt'):'Demonstration übernommen')+'</strong></p><p>Zielzustand <code>['+Lab.logical(st).join(", ")+']</code>'+(t===0?' · Antwort: '+(r.answer?'vorhanden':'nicht vorhanden'):'')+'</p><p>Hilfsmittel: '+E(Object.keys(st.refs).slice(1).concat(Object.keys(st.vars)).join(", "))+'</p>'+metrics(st)+codeBox(Lab.code(st,r.commands))+btn("copyresult",I("copy",15)+' Code kopieren',"small",'data-k="'+k+'" data-v="'+v+'" data-t="'+t+'" data-j="'+j+'"')+'</details>';
     }
     if(!any)body+='<p class="meta">Noch kein Ergebnis gesichert.</p>';body+='</section>';
   }dialog("Ergebnisse",body);
 }
 function submitDemo(){
   const steps=dem.steps;const next=newRec();next.demo=true;next.hint=4;next.commands=Lab.clone(steps);next.answer=task===0?Lab.config(variant).values.includes(Lab.config(variant).target):null;
   db.attempts[id()]=next;arrayUI.reset();replay();activeRef=s.name;form={};block=null;closeDialog();check();
 }
 function abandon(fn){
   if(block){pending=fn;dialog("Block verwerfen?",'<p>Der noch nicht ausgeführte Block wird verworfen. Euer ausgeführter Versuch bleibt gespeichert.</p><div class="actions">'+btn("confirm","Block verwerfen","primary")+btn("close","Weiterarbeiten","small")+'</div>');}else fn();
 }
 let pending=null;
 async function copy(txt){try{await navigator.clipboard.writeText(txt);toast("Java-Code kopiert.");}catch{dialog("Java-Code kopieren",'<p>Markiert den Code und kopiert ihn über das Gerätemenü.</p><textarea id="copytext" readonly>'+E(txt)+'</textarea>');$("copytext").select();}}
 document.addEventListener("input",ev=>{
   if(kind==="Array"&&ev.target.tagName==="INPUT")arrayUI.change(ev.target);
 });
 document.addEventListener("change",ev=>{
   const el=ev.target;
   if(kind==="Array"&&el.tagName==="SELECT"&&el.dataset.arrayField){arrayUI.change(el);return;}
   if(el.id==="ref"){collect();activeRef=el.value;delete form.source;render();}
   if(el.id==="answer"){rec().answer=el.value===""?null:el.value==="ja";feedback="";persist();}
   if(el.id==="auxkind")$("capfield").hidden=el.value!=="Array";
   if(el.id==="vartype")$("varval").value=el.value==="boolean"?"false":"0";
   if(el.id==="resultskind"){resultsKind=el.value;showResults();}
   if(el.id==="condmode"){const cmp=el.value==="Zahlen vergleichen";$("compare").hidden=!cmp;$("boolfield").hidden=el.value!=="Boolesche Variable";$("negfield").hidden=cmp;}
 });
 dlg.addEventListener("cancel",e=>{if(running){e.preventDefault();stop=true;}});
 dlg.addEventListener("close",()=>{clearInterval(timer);timer=null;});
 document.addEventListener("click",async ev=>{
   const b=ev.target.closest("[data-act]");
   if(!b){
     const tray=ev.target.closest("[data-array-tray]");
     if(tray&&kind==="Array"&&!running){arrayUI.remember();arrayUI.act("ref",{ref:tray.dataset.arrayTray});}
     return;
   }
   const a=b.dataset.act;
   try{
     if(running){if(a==="abort"||a==="close")stop=true;return;}
     collect();
     if(kind==="Array"){arrayUI.remember();if(a.startsWith("array-")){arrayUI.act(a.slice(6),b.dataset);return;}}
     switch(a){
       case "close":closeDialog();break;
       case "home":abandon(()=>{kind=null;block=null;render();});break;
       case "enter":load(b.dataset.k,focusTask[b.dataset.k]??0);break;
       case "task":abandon(()=>load(kind,Number(b.dataset.t)));break;
       case "guide":if(kind==="Array"){dialog("Kurzanleitung · Array",'<ol class="guide"><li>Wählt einen Speicherplatz. Im Aktionsbereich seht ihr seinen Namen und Index.</li><li>Beim Auslesen wählt ihr eine Variable oder legt direkt eine an. Beim Überschreiben wählt ihr eine Zahl, eine Variable oder einen zweiten Platz als Quelle.</li><li>Prüft euer Ziel. Erfolgreiche Versuche findet ihr unter Ergebnisse.</li></ol>');break;}dialog("Kurzanleitung",'<ol class="guide"><li><strong>Expertenbereich wählen.</strong> Untersucht zu zweit eine Datenstruktur und öffnet die erste Aufgabe.</li><li><strong>Methoden ausprobieren.</strong> Ein Klick führt den Aufruf aus. Rückgaben landen in der ausgewählten Variablen. Als Parameter könnt ihr einen Wert oder einen Variablennamen wählen.</li><li><strong>Ziel prüfen.</strong> Gebt beim Suchen zusätzlich eure Antwort an. Ein erfolgreicher Versuch wird mit Code und Aufwand gesichert.</li><li><strong>Ergebnisse vergleichen.</strong> Öffnet die nächste Aufgabe. Nutzt anschließend die Übersicht für eure Beurteilung auf dem Arbeitsblatt.</li></ol>');break;
       case "results":resultsKind=kind||resultsKind;showResults();break;
       case "helpers":helpForm();break;
       case "addvar":issue({op:"variable",name:$("varname").value.trim(),type:$("vartype").value,value:$("varval").value});break;
       case "setvar":issue({op:"setzen",out:$("setname").value,value:$("setval").value});break;
       case "addaux":issue({op:"neu",kind:$("auxkind").value,name:$("auxname").value.trim(),capacity:$("cap").value});break;
       case "op":issue(makeOp(b.dataset.op));break;
       case "undo":rec().commands.pop();replay();if(!Object.hasOwn(s.refs,activeRef))activeRef=s.name;form={};feedback="Letzte Operation zurückgenommen.";persist();render();break;
       case "reset":pending=()=>{db.attempts[id()]=newRec();persist();load(kind,task,variant);};dialog("Versuch zurücksetzen?",'<p>Diese Aufgabe startet mit dem Ausgangsdatenbestand. Bereits gesicherte Ergebnisse könnt ihr weiterhin in der Übersicht öffnen.</p><div class="actions">'+btn("confirm","Zurücksetzen","primary")+btn("close","Weiterarbeiten","small")+'</div>');break;
       case "confirm":{const fn=pending;pending=null;closeDialog();fn?.();break;}
       case "check":check();break;
       case "tab":tab=b.dataset.v;render();break;
       case "copy":await copy(Lab.code(s,rec().commands));break;
       case "copyresult":{const d=b.dataset,r=saved(d.k,Number(d.t),d.v)[Number(d.j)];await copy(Lab.code(initialFor(d.k,d.v,r),r.commands));break;}
       case "rules":rules();break;
       case "hint":hintLevel=1;rec().hint=Math.max(1,rec().hint);persist();showHints();break;
       case "hintlevel":hintLevel=Number(b.dataset.n);rec().hint=Math.max(hintLevel,rec().hint);persist();showHints();break;
       case "demo":startDemo();break;
       case "demostep":advanceDemo();break;
       case "demoauto":if(timer){clearInterval(timer);timer=null;}else timer=setInterval(advanceDemo,600);demoView();break;
       case "demoend":submitDemo();break;
       case "variants":dialog("Testfall wählen",'<p>Zusatzversuche werden getrennt von den vier Pflichtaufgaben gespeichert.</p><div class="variant-list">'+["basis","lang",...(task===0?["fehlt"]:[]),...(kind==="Array"?["reserve"]:[])].map(v=>btn("variant",variantName(v)+(v===variant?" · aktiv":""),"small",'data-v="'+v+'"')).join("")+'</div>');break;
       case "variant":closeDialog();abandon(()=>load(kind,task,b.dataset.v));break;
       case "build":build(b.dataset.b);break;
       case "beginblock":beginBlock(b.dataset.b);break;
       case "cancelblock":block=null;render();break;
       case "popblock":block.body.pop();render();break;
       case "runblock":await runBlock();break;
     }
   }catch(err){const msg=err.message||"Der Aufruf konnte nicht ausgeführt werden.";if(dlg.open){let n=dlg.querySelector(".error");if(!n){n=document.createElement("p");n.className="error";n.setAttribute("role","alert");dlg.querySelector(".dialog-body").append(n);}n.textContent=msg;}else {feedback=msg;render();toast(msg);}}
 });
 render();
})();
