"use strict";
const View = (() => {
 const escape=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const paths={lab:'<path d="m12 2 9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',book:'<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5"/>',check:'<path d="m4 12 5 5L20 6"/>',chart:'<path d="M3 3v18h18M8 16v-4m5 4V6m5 10V9"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01"/>',code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',undo:'<path d="M3 6v6h6M3 12c4-8 17-7 17 2 0 4-3 6-6 6"/>',reset:'<path d="M4 4v6h6M4 10a8 8 0 1 1 0 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',chip:'<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3"/>',save:'<path d="M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-8h8v8"/>',play:'<path d="m8 4 12 8-12 8z"/>',plus:'<path d="M12 4v16M4 12h16"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>'};
 const icon=(k,size=18)=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
 const descriptions={Array:"Über Indizes direkt auf Speicherplätze zugreifen.",Stack:"Spiele oben auf den Stapel legen und abnehmen.",Queue:"Spiele hinten anstellen und vorne entnehmen.",Liste:"Verkettete Knoten über den aktuellen Zugriff erkunden."};
 const captions={Array:"Indexzugriff",Stack:"Last In · First Out",Queue:"First In · First Out",Liste:"Verkettete Knoten"};
 function scheme(k){
   const tile=(x,y,w,h,filled=false)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+(filled?'currentColor':'var(--pale)')+'" stroke="currentColor" stroke-width="1.8"/>';
   let paths='';
   if(k==="Array")paths=[0,1,2,3].map((n)=>tile(34+n*31,31,25,27,n===1)+'<text x="'+(46+n*31)+'" y="73">'+n+'</text>').join('');
   if(k==="Stack")paths=[0,1,2].map(n=>tile(72,19+n*16,54,11,n===0)).join('')+'<path d="M61 30v40h75V30"/>';
   if(k==="Queue")paths=[0,1,2].map(n=>tile(57+n*29,31,22,26,n===0)).join('')+'<path d="M29 44h20m-13-6-7 6 7 6m109-6h24m-17-6-7 6 7 6"/>';
   if(k==="Liste")paths=[0,1,2].map(n=>tile(29+n*56,33,29,23,n===1)+(n<2?'<path d="M'+(59+n*56)+' 44h21m-7-5 7 5-7 5"/>':'')).join('');
   return '<svg class="scheme" viewBox="0 0 196 90" aria-hidden="true"><g stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round">'+paths+'</g></svg>';
 }
 function hero(){
   // Axonometric grid and memory blocks, built from a single consistent projection.
   const point=(x,y,z)=>[206+(x-y)*33,104+(x+y)*15-z*14];
   const poly=(v,fill,stroke)=>'<polygon points="'+v.map(p=>point(...p).join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.2" stroke-linejoin="round"/>';
   let grid='';
   for(let j=-8;j<=8;j++)for(const v of [[[-8,j,0],[8,j,0]],[[j,-8,0],[j,8,0]]])grid+='<polyline points="'+v.map(p=>point(...p).join(',')).join(' ')+'" fill="none" stroke="#386663" stroke-width=".65"/>';
   const block=(x,y,h,light)=>{
     const w=.85,s=light?'#96f8ce':'#58af9d',top=light?'#89f2be':'#397a70';
     return poly([[x,y,h],[x+w,y,h],[x+w,y+w,h],[x,y+w,h]],top,s)+poly([[x,y+w,0],[x+w,y+w,0],[x+w,y+w,h],[x,y+w,h]],light?'#3c9e7e':'#214f4f',s)+poly([[x+w,y,0],[x+w,y+w,0],[x+w,y+w,h],[x+w,y,h]],light?'#266c60':'#193c42',s);
   };
   let blocks='';[[-2,-2,1,0],[-1,-2,1,0],[0,-2,1,0],[-2,-1,1,0],[-1,-1,2,0],[0,-1,2,0],[1,-1,2,0],[-2,0,1,0],[-1,0,2,0],[0,0,4,1],[1,0,2,0],[-1,1,1,0],[0,1,2,0],[1,1,2,0]].sort((a,b)=>a[0]+a[1]-b[0]-b[1]).forEach(p=>blocks+=block(...p));
   return '<svg class="hero-art" viewBox="0 0 410 210" aria-hidden="true"><defs><radialGradient id="fade"><stop offset="0" stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient><mask id="gm"><rect width="410" height="210" fill="url(#fade)"/></mask></defs><g mask="url(#gm)">'+grid+'</g>'+blocks+'</svg>';
 }
 function diagram(s,ref,t){
   const d=Lab.obj(s,ref),n=d.cells.length,main=ref===s.name;
   const cells=d.cells.map((c,i)=>{
     const free=d.kind==="Array"&&i>=s.lengths[ref], hidden=t===0&&c.id!==null&&!s.seen.includes(c.id);
     const markers=d.kind==="Liste"?[i===0?"first":"",i===n-1?"last":"",i===d.cur?"current":""].filter(Boolean).join(" · "):d.kind==="Queue"?[i===0?"vorne":"",i===n-1?"hinten":""].filter(Boolean).join(" · "):d.kind==="Stack"&&i===n-1?"top":"";
     const v=hidden?"?":c.v;
     return '<div data-position="'+i+'" class="node '+(free?"free ":"")+(s.mark?.ref===ref&&s.mark.pos===i?"active ":"")+(markers.includes("current")?"current":"")+'"><span class="marker">'+markers+'</span><b>'+v+'</b>'+(d.kind==="Array"?'<small>['+i+']</small>':'')+'</div>';
   });
   return '<section data-structure="'+escape(ref)+'" class="tray kind-'+d.kind+'"><div class="tray-label"><strong>'+escape(ref)+'</strong><span>'+(main?'Hauptstruktur':'Hilfsstruktur')+(d.kind==="Array"?' · Speicher '+(s.refs[ref]+1):'')+'</span></div><div class="nodes '+d.kind+'">'+(cells.length?cells.join(""):'<em>leer</em>')+'</div><div class="tray-foot">'+(d.kind==="Array"?s.lengths[ref]+' belegt · Kapazität '+n+(s.lengths[ref]<n?' · gestrichelt = Reserve':''):n+' Element'+(n===1?'':'e'))+(d.kind==="Liste"&&d.cur<0?' · current = null':'')+'</div></section>';
 }
 function highlight(str){return str.split(/(\/\/[^\n]*|\b(?:int|Integer|boolean|new|for|while|if|true|false|null|List|Stack|Queue|\d+)\b)/g).map((s,i)=>i%2?'<span class="'+(s.startsWith("//")?"comment":"token")+'">'+escape(s)+'</span>':escape(s)).join('');}
 return {escape,icon,scheme,hero,diagram,highlight,descriptions,captions};
})();
