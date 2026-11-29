/* The interpreter and Java emitter share operation descriptors and command trees.
   Each cell carries provenance so a literal cannot count as reading an original game. */
"use strict";
const Lab = (() => {
  const kinds = ["Array","Stack","Queue","Liste"];
  const names = {Array:"daten",Stack:"stapel",Queue:"warteschlange",Liste:"liste"};
  const tasks = ["Suchen","Vertauschen","Entfernen","Hinzufügen"];
  const base = [42,18,75,31,56];
  const config = (variant = "basis") => ({
    values: variant === "lang" ? [11,42,18,75,31,56,83,24] : [...base],
    target: variant === "fehlt" ? 99 : 31, spare: variant === "reserve" ? 2 : 0
  });
  const clone = x => JSON.parse(JSON.stringify(x));
  const fail = message => { throw Error(message); };
  const cell = (v,id=null) => ({v,id});
  function create(kind,capacity=0,values=[]) {
    return {kind,cells:kind === "Array" ? Array.from({length:capacity},(_,i)=>i<values.length?values[i]:cell(0)) : [...values],cur:-1};
  }
  function initial(kind,variant="basis",legacyArray=false) {
    const cfg=config(variant), name=names[kind], data=cfg.values.map((n,i)=>cell(n,i));
    return {kind,name,variant,refs:{[name]:0},heap:[create(kind,data.length+cfg.spare,data)],lengths:{[name]:data.length},
      legacyArray,vars:kind==="Array"&&!legacyArray?{}:{wert:{type:"Integer",value:cell(null)},test:{type:"boolean",value:cell(false)}},seen:[],
      cost:{read:0,write:0,move:0,add:0,del:0,query:0,helper:0,admin:0,slots:0,variables:0},
      last:"Bereit für die erste Operation.",mark:null};
  }
  const ops={
    Array:["lesen","schreiben","anzahl","referenz"],
    Stack:["top","pop","push","isEmpty"], Queue:["front","dequeue","enqueue","isEmpty"],
    Liste:["toFirst","toLast","next","hasAccess","getContent","setContent","insert","append","remove","isEmpty"]
  };
  const categories={lesen:"read",top:"read",front:"read",getContent:"read",schreiben:"write",setContent:"write",
    toFirst:"move",toLast:"move",next:"move",insert:"add",append:"add",push:"add",enqueue:"add",
    remove:"del",pop:"del",dequeue:"del",isEmpty:"query",hasAccess:"query",anzahl:"admin",referenz:"admin"};
  const labels={read:"Lesezugriffe",write:"Schreibzugriffe",move:"Positionsbefehle",add:"Einfügeaufrufe",del:"Entfernungsaufrufe",query:"Abfragen",helper:"Hilfsstrukturen",admin:"Verwaltung",slots:"Neue Arrayplätze",variables:"Neue Variablen"};
  const total = s => Object.keys(labels).slice(0,8).reduce((n,k)=>n+s.cost[k],0);
  const obj=(s,n)=>Object.hasOwn(s.refs,n)?s.heap[s.refs[n]]:fail("Wähle eine vorhandene Datenstruktur.");
  function logical(s,n=s.name) {const d=obj(s,n);return d.cells.slice(0,d.kind==="Array"?s.lengths[n]:d.cells.length).map(c=>c.v);}
  function goal(s,t) {
    const a=[...config(s.variant).values],p=a.indexOf(75);
    if(t===1) [a[p],a[p+1]]=[a[p+1],a[p]];
    if(t===2) a.splice(a.indexOf(18),1);
    if(t===3) a.push(64);
    return a;
  }
  function verdict(s,t,answer) {
    const cfg=config(s.variant);
    if(t===0) {
      const pos=cfg.values.indexOf(cfg.target);
      if(answer===null || answer===undefined) return "Gebt zuerst an, ob ihr den Wert gefunden habt.";
      if(pos>=0 && !s.seen.includes(pos))return "Der gesuchte Originalwert wurde noch nicht ausgelesen.";
      if(pos<0 && s.seen.length!==cfg.values.length)return "Für diese Aussage müsst ihr alle ursprünglichen Werte untersucht haben.";
      if(answer!==(pos>=0)) return "Eure Antwort passt noch nicht zu den ausgelesenen Werten.";
    }
    const a=logical(s),b=goal(s,t);
    if(a.length!==b.length)return "Die Anzahl der gespeicherten Spiele passt noch nicht zum Ziel.";
    if(a.some((v,i)=>v!==b[i]))return "Prüft die Werte und ihre Reihenfolge in der Hauptstruktur.";
    return "";
  }
  const identifier=/^[A-Za-z][A-Za-z0-9_]{0,23}$/;
  const reserved=new Set(("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null var yield record sealed permits i Integer Boolean Stack Queue List Object Math System java constructor prototype").split(" "));
  function validName(s,n) {
    if(!identifier.test(n)||reserved.has(n)||n.startsWith("anzahl_")||Object.hasOwn(s.refs,n)||Object.hasOwn(s.vars,n))
      fail("Verwendet einen freien Java-Namen aus Buchstaben, Ziffern und Unterstrichen. Beginnt mit einem Buchstaben.");
  }
  function expression(s,input,index) {
    const x=String(input??"").trim();
    if(x==="true"||x==="false")return cell(x==="true");
    if(/^-?\d+$/.test(x)) {
      const n=Number(x);if(n< -2147483648||n>2147483647)fail("Die Zahl liegt außerhalb des int-Bereichs.");
      return cell(n);
    }
    const m=x.match(/^([A-Za-z][A-Za-z0-9_]*)(?:\s*([+-])\s*(\d{1,9}))?$/);
    if(!m)fail("Verwendet eine ganze Zahl, eine Variable oder einen Ausdruck wie i + 1.");
    let v;
    if(m[1]==="i" && index!==undefined) v=cell(index);
    else if(Object.hasOwn(s.vars,m[1])) v=s.vars[m[1]].value;
    else fail("Diese Variable ist hier noch nicht verfügbar.");
    if(!m[2])return {...v};
    if(typeof v.v!=="number")fail("Für die Rechnung wird eine ganze Zahl benötigt.");
    return cell((v.v+(m[2]==="+"?1:-1)*Number(m[3]))|0);
  }
  const int=c=>typeof c.v==="number"?c.v:fail("Hier wird eine ganze Zahl benötigt.");
  function assign(s,name,c) {
    if(!Object.hasOwn(s.vars,name))fail("Wählt eine vorhandene Zielvariable.");
    const type=s.vars[name].type;
    if(type==="boolean"?typeof c.v!=="boolean":typeof c.v!=="number"&&!(c.v===null&&type==="Integer"))fail("Der Rückgabewert passt nicht zum Typ der Zielvariable.");
    s.vars[name].value={...c};
  }
  function arrayIndex(s,ref,index,i) {
    const d=obj(s,ref),p=int(expression(s,index,i));
    if(d.kind!=="Array")fail("Wählt einen Arrayplatz.");
    if(p<0||p>=d.cells.length)fail("Der Index liegt außerhalb der Kapazität von "+ref+".");
    return p;
  }
  function recordRead(s,c) {
    if(c.id!==null&&!s.seen.includes(c.id))s.seen.push(c.id);
  }
  function apply(s,c,i) {
    const e=x=>expression(s,x,i), a=c.op;
    if(a==="neu"||a==="variable") {
      validName(s,c.name);
      if(a==="variable") {
        if(!["int","boolean","Integer"].includes(c.type))fail("Unbekannter Variablentyp.");
        const v=e(c.value);s.vars[c.name]={type:c.type,value:cell(null)};assign(s,c.name,v);s.cost.variables++;s.cost.admin++;
      } else {
        const cap=c.kind==="Array"?int(e(c.capacity)):0;
        if(!kinds.includes(c.kind)||cap<0||cap>64)fail("Wählt eine Kapazität zwischen 0 und 64.");
        s.refs[c.name]=s.heap.length;s.heap.push(create(c.kind,cap));s.lengths[c.name]=0;s.cost.helper++;s.cost.slots+=cap;
      }
      s.last=c.name+" wurde angelegt.";return;
    }
    if(a==="setzen"){const v=e(c.value);assign(s,c.out,v);s.cost.admin++;s.last=c.out+" = "+v.v;return;}
    const d=obj(s,c.ref), cs=d.cells, n=cs.length;
    if(!ops[d.kind].includes(a))fail("Diese Operation gehört zu einer anderen Datenstruktur.");
    let p=d.cur, r, change=false;
    const input=()=>{const v=e(c.value);if(typeof v.v==="boolean")fail("Hier wird ein Zahlenwert benötigt.");return v;};
    if(a==="lesen"||a==="schreiben"){p=int(e(c.index));if(p<0||p>=n)fail("Der Index liegt außerhalb der Kapazität von "+c.ref+".");}
    if(a==="top"||a==="pop"||a==="push")p=n-1;
    if(a==="front"||a==="dequeue")p=0;
    switch(a){
      case "lesen":case "top":case "front":case "getContent":
        r=cs[p]||cell(null);recordRead(s,r);
        if(c.declare){validName(s,c.out);s.vars[c.out]={type:"int",value:cell(null)};s.cost.variables++;}
        break;
      case "isEmpty":r=cell(n===0);break;
      case "hasAccess":r=cell(p>=0);break;
      case "schreiben":{
        let v;
        if(c.from){
          const j=arrayIndex(s,c.from.ref,c.from.index,i);
          v=obj(s,c.from.ref).cells[j];recordRead(s,v);s.cost.read++;
        }else v=input();
        int(v);cs[p]={...v};change=true;break;
      }
      case "setContent":{const v=input();if(p>=0&&v.v!==null){cs[p]=v;change=true;}break;}
      case "anzahl":{const k=int(e(c.value));if(k<0||k>n)fail("Die logische Anzahl muss innerhalb der Kapazität liegen.");s.lengths[c.ref]=k;change=true;break;}
      case "referenz":if(obj(s,c.source).kind!=="Array")fail("Die Quelle muss ein Array sein.");s.refs[c.ref]=s.refs[c.source];s.lengths[c.ref]=s.lengths[c.source];change=true;break;
      case "push":case "enqueue":case "append":case "insert":{
        const v=input();if(v.v===null||a==="insert"&&n&&p<0)break;
        if(n>=128)fail("Die Laborgrenze von 128 Elementen ist erreicht.");
        if(a==="insert"&&p>=0){cs.splice(p,0,v);d.cur++;}else {p=n;cs.push(v);} change=true;break;}
      case "pop":case "dequeue":case "remove":
        if(cs[p]){cs.splice(p,1);if(d.kind==="Liste"&&p>=cs.length)d.cur=-1;change=true;}break;
      case "toFirst":d.cur=n?0:-1;break;
      case "toLast":d.cur=n-1;break;
      case "next":d.cur=p>=0&&p+1<n?p+1:-1;break;
    }
    s.cost[categories[a]]++;
    s.mark={ref:c.ref,pos:categories[a]==="move"?d.cur:p,op:a};
    if(r){assign(s,c.out,r);s.last=c.out+" = "+r.v;}
    else if(s.kind==="Array"&&a==="referenz")s.last=c.ref+" verweist jetzt wie "+c.source+" auf Speicher "+(s.refs[c.ref]+1)+".";
    else if(s.kind==="Array"&&a==="schreiben")s.last=c.ref+"["+p+"] enthält jetzt "+cs[p].v+".";
    else s.last=(a==="anzahl"?"Anzahl geändert":a==="referenz"?"Referenz zugewiesen":a+"()")+(change||categories[a]==="move"?" · ausgeführt":" · ohne Änderung");
  }
  function test(s,c,i){
    if(["isEmpty","hasAccess"].includes(c.mode)){
      const d=obj(s,c.ref);if(!ops[d.kind].includes(c.mode))fail("Diese Abfrage ist hier nicht möglich.");
      s.cost.query++;const v=c.mode==="isEmpty"?d.cells.length===0:d.cur>=0;return c.neg?!v:v;
    }
    if(c.mode==="bool"){const v=expression(s,c.left,i).v;if(typeof v!=="boolean")fail("Wählt eine boolesche Variable.");return c.neg?!v:v;}
    const l=int(expression(s,c.left,i)),r=int(expression(s,c.right,i));
    const values={"==":l===r,"!=":l!==r,"<":l<r,"<=":l<=r,">":l>r,">=":l>=r};
    if(!Object.hasOwn(values,c.sign))fail("Unbekannter Vergleich.");return values[c.sign];
  }
  // Yield at every instruction and guard, including an empty loop's guard.
  function* run(s,cmd,i) {
    if(!cmd.block){yield;apply(s,cmd,i);return;}
    const body=function*(idx){for(const child of cmd.body)yield* run(s,child,idx);};
    if(cmd.block==="for"){for(let j=0;j<cmd.times;j++){yield;yield* body(j);}}
    else if(cmd.block==="if"){yield;if(test(s,cmd.cond,i))yield* body(i);}
    else {while(true){yield;if(!test(s,cmd.cond,i))break;yield* body(i);}}
  }
  // Check every branch before execution, including branches that are skipped.
  function validate(s,cmd,loopIndex=false) {
    const sample=clone(s);
    for(const v of Object.values(sample.vars))v.value=cell(v.type==="boolean"?false:0);
    const ev=x=>expression(sample,x,loopIndex?0:undefined);
    if(cmd.block){
      if(!["for","while","if"].includes(cmd.block))fail("Unbekannter Block.");
      if(cmd.block==="for"){
        if(!Number.isInteger(cmd.times)||cmd.times<0||cmd.times>128||loopIndex)fail("Wählt 0 bis 128 Wiederholungen. Verschachtelte Zählschleifen sind gesperrt.");
      }else test(sample,cmd.cond,loopIndex?0:undefined);
      for(const child of cmd.body){
        if(child.declare||["neu","variable"].includes(child.op))fail("Legt Hilfsmittel vor dem Block an.");
        validate(s,child,loopIndex||cmd.block==="for");
      }
      return;
    }
    if(cmd.op==="neu"||cmd.op==="variable"){apply(clone(s),cmd);return;}
    if(cmd.op==="setzen"){assign(sample,cmd.out,ev(cmd.value));return;}
    const d=obj(s,cmd.ref);
    if(!ops[d.kind].includes(cmd.op))fail("Unbekannte Methode.");
    if(cmd.index!==undefined)int(ev(cmd.index));
    if(cmd.value!==undefined)int(ev(cmd.value));
    if(cmd.from){if(cmd.op!=="schreiben"||obj(s,cmd.from.ref).kind!=="Array")fail("Wählt ein Quellarray.");int(ev(cmd.from.index));}
    if(cmd.declare){
      if(cmd.op!=="lesen")fail("Der Startwert muss aus einem Array gelesen werden.");
      validName(s,cmd.out);sample.vars[cmd.out]={type:"int",value:cell(0)};
    }
    if(cmd.op==="referenz"&&obj(s,cmd.source).kind!=="Array")fail("Wählt eine Arrayreferenz.");
    const tag=categories[cmd.op];
    if(tag==="read"||tag==="query")assign(sample,cmd.out,cell(tag==="read"?0:false));
  }
  function execute(s,cmd,limit=3000){
    validate(s,cmd);
    const draft=clone(s);let steps=0;
    for(const _ of run(draft,cmd))if(++steps>limit)fail("Ausführungsgrenze erreicht. Der Block wurde zurückgenommen.");
    return draft;
  }
  const type=k=>k==="Array"?"int[]":(k==="Liste"?"List":k)+"<Integer>";
  const expr=x=>String(x).trim().replace(/\b0+(\d+)/g,"$1");
  function condition(c){
    if(c.mode==="isEmpty"||c.mode==="hasAccess")return (c.neg?"!":"")+c.ref+"."+c.mode+"()";
    if(c.mode==="bool")return (c.neg?"!":"")+c.left;
    return "(int) ("+expr(c.left)+") "+c.sign+" (int) ("+expr(c.right)+")";
  }
  function java(c,level=0){
    const pad="    ".repeat(level);
    if(c.block){const head=c.block==="for"?"for (int i = 0; i < "+c.times+"; i++)":c.block+" ("+condition(c.cond)+")";
      return pad+head+" {\n"+c.body.map(x=>java(x,level+1)).join("\n")+"\n"+pad+"}";}
    let line;const a=c.op, ref=c.ref;
    if(a==="neu")line=type(c.kind)+" "+c.name+" = new "+(c.kind==="Array"?"int["+expr(c.capacity)+"]":type(c.kind)+"()")+";"+(c.kind==="Array"?"\n"+pad+"int anzahl_"+c.name+" = 0;":"");
    else if(a==="variable")line=c.type+" "+c.name+" = "+expr(c.value)+";";
    else if(a==="setzen")line=c.out+" = "+expr(c.value)+";";
    else if(a==="lesen")line=(c.declare?"int ":"")+c.out+" = "+ref+"["+expr(c.index)+"];";
    else if(a==="schreiben")line=ref+"["+expr(c.index)+"] = "+(c.from?c.from.ref+"["+expr(c.from.index)+"]":expr(c.value))+";";
    else if(a==="anzahl")line="anzahl_"+ref+" = "+expr(c.value)+";";
    else if(a==="referenz")line=ref+" = "+c.source+";\n"+pad+"anzahl_"+ref+" = anzahl_"+c.source+";";
    else line=(c.out?c.out+" = ":"")+ref+"."+a+"("+(c.value===undefined?"":expr(c.value))+");";
    return pad+line;
  }
  function code(s,commands){
    return "// Methodenrumpf · "+type(s.kind)+" "+s.name+" ist vorgegeben.\n"+(s.kind==="Array"?"int anzahl_"+s.name+" = "+config(s.variant).values.length+";\n":"")+(s.kind!=="Array"||s.legacyArray?"Integer wert = null;\nboolean test = false;\n":"")+commands.map(x=>java(x)).join("\n");
  }
  return {kinds,names,tasks,config,initial,clone,ops,labels,categories,total,obj,logical,goal,verdict,apply,run,execute,validate,java,code,test,type,validName,expression};
})();
if(typeof module!=="undefined")module.exports=Lab;

