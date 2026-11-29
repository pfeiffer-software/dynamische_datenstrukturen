"use strict";
const Lessons = (() => {
  const titles=["Einen Wert suchen","Zwei Werte vertauschen","Ein Spiel entfernen","Ein Spiel hinzufügen"];
  function brief(s,t){
    const target=Lab.config(s.variant).target;
    if(s.kind==="Array"&&t===0)return "Kommt "+target+" im Array vor? Lest die Werte aus und erhaltet die ursprüngliche Reihenfolge.";
    return ["Untersucht, ob "+target+" vorkommt. Lest die Werte mit den Methoden aus und erhaltet die ursprüngliche Reihenfolge.",
      "Vertauscht die benachbarten Werte 75 und 31. Alle anderen Spiele sollen ihren Platz behalten.",
      "Entfernt das Spiel mit der Bewertung 18. Erhaltet die Reihenfolge der übrigen Spiele.",
      "Fügt die Bewertung 64 am Ende des Datenbestands hinzu. Erhaltet alle bisherigen Spiele."][t];
  }
  const hints={
    Array:[
      ["Wie erreicht ihr einen Speicherplatz?","Untersucht die belegten Plätze über ihre Indizes.","Wählt Platz 0 und lest den Wert in eine neue Variable. Wählt den nächsten Platz und verwendet dieselbe Variable, bis ihr entscheiden könnt."],
      ["Was passiert mit dem alten Wert beim Überschreiben?","Sichert einen Wert in einer Variablen. Den anderen könnt ihr direkt von seinem Speicherplatz übernehmen.","Lest 75 in temp. Überschreibt diesen Platz mit dem Inhalt des Nachbarplatzes. Schreibt anschließend temp an den Platz, an dem 31 stand."],
      ["Wie lässt sich eine Lücke in der Mitte schließen?","Verschiebt die nachfolgenden Werte jeweils um einen Platz nach links.","Wählt die Lücke als Ziel und den rechten Nachbarn als Quelle. Wiederholt das Verschieben bis zum letzten Spiel. Ändert dann die Anzahl belegter Plätze."],
      ["Ist hinter dem letzten Spiel noch ein Platz frei?","Prüft die Kapazität. Ist das Array voll, braucht ihr ein größeres Array.","Wählt bei Platzmangel »+ Neues Array« und übertragt die bisherigen Spiele. Schreibt 64 an den nächsten Platz und ändert die Anzahl belegter Plätze. Ein zusätzliches Array könnt ihr dann als Hauptarray verwenden."]],
    Stack:[
      ["Wie kommt ihr an ein verdecktes Spiel unter dem obersten?","Sichert abgenommene Spiele, damit ihr den Stapel wiederherstellen könnt.","Lest oben mit top(). Sichert den Wert vor pop(). Legt abgenommene Werte in umgekehrter Abnahmereihenfolge wieder auf."],
      ["Welche Elemente liegen über den beiden Tauschpartnern?","Sichert die verdeckenden Elemente und die beiden Tauschpartner getrennt.","Nehmt die oberen Werte nacheinander mit top() und pop() ab. Legt die Tauschpartner in vertauschter Reihenfolge und anschließend die übrigen Werte zurück."],
      ["Welche Spiele versperren den Zugriff auf 18?","Lagert die darüberliegenden Spiele in einen Hilfsstapel um.","Lest jeden oberen Wert, legt ihn auf den Hilfsstapel und entfernt ihn vom Hauptstapel. Entfernt 18. Übertragt die ausgelagerten Spiele zurück."],
      ["Wo liegt das Ende des Datenbestands in der Stapelansicht?","Die letzte Bewertung steht oben auf dem Stapel.","Wählt den Hauptstapel, tragt 64 als Parameter ein und legt den Wert mit push auf."]],
    Queue:[
      ["Wie könnt ihr die Vorderseite wechseln und trotzdem alle Spiele behalten?","Stellt untersuchte Spiele hinten wieder an. Achtet auf die Ausgangsreihenfolge.","Lest mit front(), entfernt vorne und fügt den gemerkten Wert hinten an. Nach einer vollständigen Runde ist die ursprüngliche Reihenfolge wiederhergestellt."],
      ["Wie könnt ihr einen Tauschpartner kurz zurückhalten?","Dreht die Queue bis zum ersten Tauschpartner. Puffert diesen, während der zweite hinten angestellt wird.","Stellt alle Werte vor 75 hinten an. Nehmt 75 in eine eigene Variable. Stellt zuerst 31 und danach 75 hinten an. Dreht die übrigen Werte an ihren Platz."],
      ["Was unterscheidet 18 von den übrigen Werten beim Durchlaufen der Queue?","Verarbeitet die ursprüngliche Queue genau einmal. Stellt die Werte, die bleiben sollen, wieder hinten an.","Lest den vordersten Wert und entfernt ihn. Fügt ihn nur dann hinten an, wenn er bleiben soll. Wiederholt dies für alle ursprünglichen Spiele."],
      ["An welchem Ende nimmt die Queue neue Werte auf?","Nutzt den regulären Zugang am hinteren Ende der Queue.","Wählt die Hauptqueue, gebt 64 als Parameter ein und führt enqueue aus."]],
    Liste:[
      ["Wohin zeigt current zu Beginn?","Setzt den Zugriff auf den ersten Knoten und untersucht nacheinander dessen Inhalt und die folgenden Knoten.","Führt toFirst() und getContent() aus. Wechselt mit next() weiter und lest erneut, solange ein aktueller Knoten existiert."],
      ["Welche Inhalte könnt ihr ändern, ohne Knoten zu entfernen?","Sichert die beiden Werte und überschreibt die Inhalte der beiden Knoten.","Geht zu 75 und speichert den Inhalt. Geht zu 31 und speichert auch diesen Wert. Schreibt 75 in den zweiten Knoten. Navigiert erneut zum ersten Tauschpartner und schreibt dort 31 hinein."],
      ["Welchen Knoten kann remove() entfernen?","Bewegt current bis zum Knoten mit der Bewertung 18.","Setzt current mit toFirst(). Geht mit next() zum gesuchten Knoten und entfernt ihn. Beobachtet den neuen aktuellen Knoten."],
      ["Welche Methode fügt unabhängig von current hinten ein?","Für das Anhängen braucht ihr keinen gültigen Zugriff.","Wählt die Hauptliste, gebt 64 als Parameter ein und führt append aus."]]
  };
  // Demonstrations use exactly the same primitive commands as the manual controls.
  function demo(s,t){
    const {values,target,spare}=Lab.config(s.variant),n=values.length,ref=s.name,cmds=[];
    const op=(op,extra={},r=ref)=>cmds.push({op,ref:r,...extra});
    const variable=(name)=>cmds.push({op:"variable",type:"Integer",name,value:"0"});
    const aux=(kind,capacity=0)=>cmds.push({op:"neu",name:"hilfe",kind,capacity:String(capacity)});
    const read=(out="wert",r=ref)=>op({Stack:"top",Queue:"front",Liste:"getContent"}[s.kind],{out},r);
    const take=(r=ref)=>op(s.kind==="Stack"?"pop":"dequeue",{},r);
    const put=(value="wert",r=ref)=>op({Stack:"push",Queue:"enqueue",Liste:"append"}[s.kind],{value},r);
    const times=(k,fn)=>{for(let i=0;i<k;i++)fn(i);};
    const rotate=()=>{read();take();put();};
    const move=(from,to)=>{read("wert",from);take(from);put("wert",to);};
    const idx=values.indexOf(75), rem=values.indexOf(18), found=values.indexOf(target);
    if(s.kind==="Array"){
      const readAt=(index,declare=false)=>op("lesen",{index:String(index),out:"temp",declare});
      const copy=(to,dest,from,src)=>op("schreiben",{index:String(dest),from:{ref:from,index:String(src)}},to);
      if(t===0)times(found<0?n:found+1,i=>readAt(i,i===0));
      if(t===1){readAt(idx,true);copy(ref,idx,ref,idx+1);op("schreiben",{index:String(idx+1),value:"temp"});}
      if(t===2){for(let i=rem+1;i<n;i++)copy(ref,i-1,ref,i);op("anzahl",{value:String(n-1)});}
      if(t===3){
        const dest=spare?ref:"neuesArray";
        if(!spare){cmds.push({op:"neu",name:dest,kind:"Array",capacity:String(n+1)});times(n,i=>copy(dest,i,ref,i));}
        op("schreiben",{index:String(n),value:"64"},dest);op("anzahl",{value:String(n+1)},dest);
        if(!spare)op("referenz",{source:dest});
      }
    }
    if(s.kind==="Stack"){
      if(t===0||t===2){aux("Stack");const above=t===2?n-1-rem:found<0?n:n-1-found;
        times(above,()=>move(ref,"hilfe"));if(t===2)take();else if(found>=0)read();times(above,()=>move("hilfe",ref));}
      if(t===1){aux("Stack");variable("erster");times(n-idx-2,()=>move(ref,"hilfe"));read("erster");take();read();take();put("erster");put();times(n-idx-2,()=>move("hilfe",ref));}
      if(t===3)put("64");
    }
    if(s.kind==="Queue"){
      if(t===0)times(n,rotate);
      if(t===1){times(idx,rotate);variable("merker");read("merker");take();rotate();put("merker");times(n-idx-2,rotate);}
      if(t===2){times(rem,rotate);take();times(n-rem-1,rotate);}
      if(t===3)put("64");
    }
    if(s.kind==="Liste"){
      const go=p=>{op("toFirst");times(p,()=>op("next"));};
      if(t===0){op("toFirst");times(found<0?n:found+1,i=>{if(i)op("next");read();});}
      if(t===1){variable("merker");go(idx);read("merker");op("next");read();op("setContent",{value:"merker"});go(idx);op("setContent",{value:"wert"});}
      if(t===2){go(rem);op("remove");}
      if(t===3)put("64");
    }
    return cmds;
  }
  return {titles,brief,hints,demo};
})();
if(typeof module!=="undefined")module.exports=Lessons;
