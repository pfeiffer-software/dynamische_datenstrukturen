"use strict";
// Array-specific interaction state. Selections and previews never change the interpreter state.
const ArrayWorkspace = (() => {
  const {escape:E,icon,highlight}=View;
  const button=(act,text,attrs="",style="small")=>'<button type="button" class="'+style+'" data-act="array-'+act+'" '+attrs+'>'+text+'</button>';
  const opt=(v,text,current)=>'<option value="'+E(v)+'" '+(v===current?'selected':'')+'>'+E(text)+'</option>';
  const field=(label,html)=>'<label class="field"><span>'+label+'</span>'+html+'</label>';
  const input=(id,v,list="",hint="")=>'<input data-array-field="'+id+'" value="'+E(v)+'" '+(list?'list="'+list+'"':'')+' placeholder="'+E(hint)+'" autocomplete="off">';
  const select=(id,values,selected)=>'<select data-array-field="'+id+'">'+values.map(([v,t])=>opt(v,t,selected)).join("")+'</select>';
  const attrs=n=>'data-ref="'+E(n)+'"';
  function freeName(s,base){
    let n=base,i=2;
    while(Object.hasOwn(s.vars,n)||Object.hasOwn(s.refs,n))n=base+i++;
    return n;
  }
  function create({state,getBlock,issue,render,canUndo}){
    let ui;
    function reset(){
      ui={ref:"daten",index:"0",mode:"read",out:"",name:"temp",sourceType:"number",number:"",sourceVar:"",
        from:null,picking:false,count:"",editor:"",editName:"",editVal:"",newName:"",newType:"int",initial:"",
        arrayName:"",capacity:"",advanced:false,code:false};
    }
    reset();
    const numeric=s=>Object.keys(s.vars).filter(n=>s.vars[n].type!=="boolean");
    function normalize(){
      const s=state(),nums=numeric(s);
      if(!Object.hasOwn(s.refs,ui.ref))ui.ref=s.name;
      if(ui.from&&!Object.hasOwn(s.refs,ui.from.ref)){ui.from=null;ui.picking=ui.sourceType==="slot";}
      if(!getBlock()){
        if(!/^\d+$/.test(ui.index))ui.index="0";
        if(ui.from&&!/^\d+$/.test(ui.from.index))ui.from.index="0";
      }else if(ui.out==="@new"&&nums.length)ui.out=nums[0];
      if(!nums.includes(ui.out)&&ui.out!=="@new")ui.out=nums[0]||"@new";
      if(!nums.includes(ui.sourceVar))ui.sourceVar=nums[0]||"";
      if(ui.sourceType==="var"&&!nums.length)ui.sourceType="number";
      if(ui.editor==="editVar"&&!Object.hasOwn(s.vars,ui.editName))ui.editor="";
    }
    function command(){
      const ref=ui.ref,index=ui.index;
      if(ui.mode==="count")return {op:"anzahl",ref,value:ui.count};
      if(ui.mode==="read"){
        if(getBlock()&&ui.out==="@new")throw Error("Legt vor dem Block eine Zahlenvariable an.");
        return {op:"lesen",ref,index,out:ui.out==="@new"?ui.name.trim():ui.out,...(ui.out==="@new"?{declare:true}:{})};
      }
      if(ui.sourceType==="slot"){
        if(!ui.from||ui.picking)throw Error("Wählt den Quellplatz im Array.");
        return {op:"schreiben",ref,index,from:{...ui.from}};
      }
      return {op:"schreiben",ref,index,value:ui.sourceType==="var"?ui.sourceVar:ui.number};
    }
    function preview(){
      try{
        const c=command();
        if(c.value===""||c.out===""||c.index===""||c.from?.index==="")return "Angaben ergänzen";
        return Lab.java(c);
      }catch(e){return e.message;}
    }
    function arrays(s,t){
      return Object.keys(s.refs).map(n=>{
        const d=Lab.obj(s,n);
        if(d.kind!=="Array")return View.diagram(s,n,t); // Read-only view of legacy auxiliary structures.
        const active=ui.ref===n,main=n===s.name,len=s.lengths[n],capacity=d.cells.length;
        const cells=d.cells.map((c,i)=>{
          const hidden=t===0&&c.id!==null&&!s.seen.includes(c.id),selected=active&&String(i)===ui.index;
          const source=ui.mode==="write"&&ui.sourceType==="slot"&&ui.from?.ref===n&&ui.from.index===String(i);
          return button("slot",'<b>'+E(hidden?"?":c.v)+'</b><small>['+i+']</small>',attrs(n)+' data-idx="'+i+'" aria-pressed="'+selected+'" aria-label="'+E(n)+' Platz '+i+', '+(hidden?"verdeckt":'Wert '+c.v)+(i>=len?", Reserve":"")+'"',
            'array-slot'+(selected?' selected':'')+(i>=len?' reserve':'')+(source?' source':''));
        }).join("");
        const aliases=Object.keys(s.refs).filter(k=>k!==n&&s.refs[k]===s.refs[n]);
        return '<section class="array-tray '+(active?'editing':'')+'" data-array-tray="'+E(n)+'"><div class="array-tray-head">'+
          button("ref",'<strong>'+E(n)+'</strong> '+(main?'<span class="array-badge">Hauptarray</span>':''),attrs(n),"array-name")+
          '<span class="array-meta">Speicher '+(s.refs[n]+1)+'</span></div><div class="array-slots">'+(cells||'<em>Keine Speicherplätze</em>')+'</div>'+
          '<div class="array-spec"><span>Kapazität <b>'+capacity+'</b></span><span>Gespeicherte Elemente <b>'+len+'</b></span>'+
          button("count","Anzahl belegter Plätze ändern",attrs(n),"link")+'</div>'+
          (len<capacity?'<div class="array-note">Gestrichelt = Reserve außerhalb des Datenbestands.</div>':'')+
          (aliases.length?'<div class="array-note">Gemeinsamer Speicher mit <code>'+aliases.map(E).join(", ")+'</code>.</div>':'')+
          (!main&&s.refs[n]!==s.refs[s.name]?button("promote","Als Hauptarray verwenden",attrs(n)):'')+'</section>';
      }).join("");
    }
    function editor(s){
      if(ui.editor==="newArray")return '<div class="array-inline"><strong>Neues Array</strong><div class="parameters">'+field("Arrayname",input("arrayName",ui.arrayName))+field("Kapazität",input("capacity",ui.capacity,"array-numbers","0–64"))+'</div>'+button("saveArray","Array anlegen")+' '+button("dismiss","Abbrechen","","link")+'</div>';
      if(ui.editor==="newVar")return '<div class="array-inline"><div class="parameters">'+field("Name",input("newName",ui.newName))+field("Typ",select("newType",[["int","int"],["boolean","boolean"]],ui.newType))+field("Startwert (optional)",input("initial",ui.initial,ui.newType==="int"?"array-numbers":"array-booleans",ui.newType==="int"?"Standard: 0":"Standard: false"))+'</div>'+button("saveVar","Variable anlegen")+' '+button("dismiss","Abbrechen","","link")+'</div>';
      if(ui.editor==="editVar")return '<div class="array-inline"><div class="parameters">'+field("Neuer Wert für "+ui.editName,input("editVal",ui.editVal,s.vars[ui.editName].type==="boolean"?"array-booleans":"array-numbers"))+'</div>'+button("assign",getBlock()?"Zuweisung zum Block hinzufügen":"Wert zuweisen")+' '+button("dismiss","Abbrechen","","link")+'</div>';
      return "";
    }
    function variables(s){
      const rows=Object.entries(s.vars).map(([n,v])=>button("editVar",'<small>'+E(v.type)+'</small> <b>'+E(n)+'</b> = '+E(v.value.v),'data-name="'+E(n)+'" title="Wert ändern"',"array-variable")).join("");
      return '<section class="array-vars"><div class="inline-head"><h3>Variablen</h3>'+button("newVar","+ Neue Variable",getBlock()?"disabled":"")+'</div>'+
        (rows?'<div class="array-varlist">'+rows+'</div>':'<p class="array-note">Noch keine Variable. Beim Auslesen könnt ihr die erste anlegen.</p>')+
        (["newVar","editVar"].includes(ui.editor)?editor(s):'')+'</section>';
    }
    function actionPane(s){
      const block=getBlock(),nums=numeric(s),mode=ui.mode;
      const readOptions=nums.map(n=>[n,n]);
      if(!block)readOptions.push(["@new","+ Neue int-Variable"]);
      const sourceOptions=[["number","Zahl"],...(nums.length?[["var","Variable"]]:[]),["slot","Speicherplatz"]];
      let controls="";
      if(mode==="count")controls=field("Neue Anzahl belegter Speicherplätze",input("count",ui.count,"array-numbers"))+'<p class="array-note">Hiermit ändert ihr, wie viele Elemente zum Datenbestand gehören. Die Kapazität des Arrays bleibt unverändert.</p>';
      else{
        if(block)controls+=field("Zielindex oder Ausdruck",input("index",ui.index,"array-indices"));
        if(mode==="read"){
          if(readOptions.length)controls+=field("Speichern in",select("out",readOptions,ui.out));
          if(!block&&ui.out==="@new")controls+=field("Name der neuen int-Variablen",input("name",ui.name));
          if(block&&!nums.length)controls+='<p class="array-note">Für eine Leseschleife braucht ihr eine zuvor angelegte int-Variable.</p>';
        }else{
          controls+=field("Wert übernehmen aus",select("sourceType",sourceOptions,ui.sourceType));
          if(ui.sourceType==="number")controls+=field("Neuer Wert",input("number",ui.number,"","Zahl eingeben"));
          if(ui.sourceType==="var")controls+=field("Variable",select("sourceVar",nums.map(n=>[n,n]),ui.sourceVar));
          if(ui.sourceType==="slot"){
            controls+='<div class="array-source">'+(ui.picking?'<b>Jetzt den Quellplatz im Array anklicken.</b>':button("pick","Quelle: "+E(ui.from?.ref??"Platz wählen")+(ui.from?'['+E(ui.from.index)+']':'')))+'</div>';
            if(block&&ui.from&&!ui.picking)controls+=field("Quellindex oder Ausdruck",input("fromIndex",ui.from.index,"array-indices"));
          }
        }
      }
      const label=mode==="read"?"Wert auslesen":mode==="write"?"Wert überschreiben":"Anzahl ändern";
      return '<section class="panel array-actions"><div class="panel-head"><h3>'+icon("chip")+' Aktion</h3><code>'+E(ui.ref)+(mode==="count"?"":"["+E(ui.index)+"]")+'</code></div><div class="array-action-body">'+
        '<div class="array-modes">'+[["read","Auslesen"],["write","Überschreiben"]].map(([v,t])=>button("mode",t,'data-mode="'+v+'" aria-pressed="'+(mode===v)+'"',mode===v?'selected':'')).join("")+'</div>'+
        (block?'<div class="array-block-note">Block bearbeiten · '+E(block.block)+'</div>':'')+
        '<div class="array-fields">'+controls+'</div><code class="array-preview" id="array-preview">'+E(preview())+'</code>'+
        button("apply",block?"Anweisung zum Block hinzufügen":label,((mode==="read"&&block&&!nums.length)||(mode==="write"&&ui.sourceType==="slot"&&ui.picking))?"disabled":"","primary")+'</div></section>';
    }
    function bench(t){
      normalize();const s=state(),block=getBlock();
      return '<div class="array-bench"><section class="panel array-memory"><div class="panel-head"><h3>'+icon("lab")+' Arrayspeicher</h3><div>'+
        button("newArray","+ Neues Array",block?"disabled":"")+' <button class="square" data-act="undo" aria-label="Letzte Operation rückgängig" '+(canUndo()&&!block?"":"disabled")+'>'+icon("undo",16)+'</button><button class="square" data-act="reset" aria-label="Versuch zurücksetzen">'+icon("reset",16)+'</button></div></div>'+
        '<div class="array-scroll"><p class="array-instruction">'+(ui.picking?"Wählt den Platz, dessen Wert ihr übernehmen wollt.":"Wählt einen Speicherplatz und führt eine Aktion aus.")+'</p>'+arrays(s,t)+(ui.editor==="newArray"?editor(s):"")+'</div>'+
        variables(s)+'<div class="status" role="status">'+E(s.last)+'</div></section>'+actionPane(s)+'</div>';
    }
    function metrics(s){
      const entries=[["Lesezugriffe",s.cost.read],["Schreibzugriffe",s.cost.write],["Verwaltung",s.cost.admin+s.cost.helper],["Zusätzliche Variablen",s.cost.variables],["Neue Arrayplätze",s.cost.slots]];
      return '<div class="array-metrics">'+entries.map(([n,v],i)=>'<div class="'+(i>2?'space':'')+'"><b>'+v+'</b> '+n+'</div>').join("")+'</div>';
    }
    function tools(s,commands,blockHtml,codeBox){
      const nums=numeric(s),forLoop=getBlock()?.block==="for";
      const data=(id,items)=>'<datalist id="'+id+'">'+items.map(x=>'<option value="'+E(x)+'">').join("")+'</datalist>';
      return '<div class="array-bottom"><section class="panel array-cost"><div class="inline-head"><h3>Untersuchungsaufwand</h3><button class="link" data-act="rules">Zählregeln</button></div>'+metrics(s)+'</section>'+
        '<details class="panel array-details" data-array-details="code" '+(ui.code?'open':'')+'><summary>Java-Code</summary><div><button class="small" data-act="copy">Code kopieren</button>'+codeBox(Lab.code(s,commands))+'</div></details>'+
        '<details class="panel array-details" data-array-details="advanced" '+(ui.advanced||getBlock()?'open':'')+'><summary>Erweiterte Werkzeuge</summary><div>'+blockHtml+'</div></details></div>'+
        data("array-indices",[...(forLoop?["i","i + 1","i - 1"]:[]),...nums])+data("array-numbers",nums)+data("array-booleans",["true","false",...Object.keys(s.vars).filter(n=>s.vars[n].type==="boolean")]);
    }
    function remember(){document.querySelectorAll("[data-array-details]").forEach(d=>ui[d.dataset.arrayDetails]=d.open);}
    function change(el){
      const n=el.dataset.arrayField;if(!n)return;
      if(n==="fromIndex"){if(ui.from)ui.from.index=el.value;}
      else ui[n]=el.value;
      if(n==="sourceType"){ui.picking=el.value==="slot"&&!ui.from;}
      if(n==="out"&&el.value==="@new")ui.name=freeName(state(),"temp");
      if(["out","sourceType","newType"].includes(n)){remember();render();}
      else {const p=document.getElementById("array-preview");if(p)p.textContent=preview();}
    }
    function act(a,d){
      const s=state();
      switch(a){
        case "slot":
          if(ui.picking){ui.from={ref:d.ref,index:d.idx};ui.picking=false;}
          else{ui.ref=d.ref;ui.index=d.idx;if(ui.mode==="count")ui.mode="read";}
          break;
        case "ref":ui.ref=d.ref;ui.index="0";ui.picking=false;break;
        case "mode":ui.mode=d.mode;ui.picking=ui.mode==="write"&&ui.sourceType==="slot"&&!ui.from;break;
        case "count":ui.ref=d.ref;ui.mode="count";ui.picking=false;ui.count=String(s.lengths[d.ref]);break;
        case "pick":ui.picking=true;break;
        case "apply":{
          const c=command();issue(c);
          if(c.declare)ui.out=c.out;
          break;}
        case "newArray":ui.editor="newArray";ui.arrayName=freeName(s,"neuesArray");ui.capacity="";break;
        case "newVar":ui.editor="newVar";ui.newName=freeName(s,"temp");ui.newType="int";ui.initial="";break;
        case "editVar":ui.editor="editVar";ui.editName=d.name;ui.editVal=String(s.vars[d.name].value.v);break;
        case "assign":issue({op:"setzen",out:ui.editName,value:ui.editVal});ui.editor="";break;
        case "saveVar":{const name=ui.newName.trim();issue({op:"variable",name,type:ui.newType,value:ui.initial.trim()||(ui.newType==="boolean"?"false":"0")});if(ui.newType==="int")ui.out=name;ui.editor="";break;}
        case "saveArray":{const name=ui.arrayName.trim();issue({op:"neu",name,kind:"Array",capacity:ui.capacity});ui.editor="";ui.ref=name;ui.index="0";ui.picking=false;break;}
        case "promote":issue({op:"referenz",ref:s.name,source:d.ref});ui.ref=s.name;ui.index="0";break;
        case "dismiss":ui.editor="";break;
      }
      render();
      if(a==="newArray"||a==="newVar"||a==="editVar"){
        const first=document.querySelector(".array-inline input");first?.focus();first?.select();
      }
    }
    return {bench,tools,metrics,change,remember,act,reset};
  }
  return {create};
})();
