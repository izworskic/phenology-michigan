import {useEffect,useState} from "react";
import {birdArea,recentDay} from "../lib/bird-areas.mjs";

function valid(sample,id,today) {
  return sample?.id===id && sample.asOf===today && Array.isArray(sample.birds) &&
    (sample.state==="ready" ? sample.birds.length>0 : sample.state==="empty" && sample.birds.length===0) &&
    sample.birds.every(x=>x?.name && recentDay(x.date,today));
}

// Key the visible result by area, including during the render before the
// request effect runs. A late response for a previous region cannot win.
export function useRegionalBirds(id,today,bayBirds,initial,enabled=true){
  const [current,setCurrent]=useState(null);
  const [retryCount,retry]=useState(0);
  const bay=id==="saginaw-bay" && bayBirds?.length>0;
  const seed=valid(initial,id,today);
  const area=birdArea(id);
  useEffect(()=>{
    if(!enabled || bay || seed || !birdArea(id))return;
    const controller=new AbortController();
    let active=true;
    const timeout=setTimeout(()=>controller.abort(),7000);
    setCurrent(null);
    fetch("/api/region-birds?region="+encodeURIComponent(id),{signal:controller.signal})
      .then(r=>r.ok?r.json():null)
      .then(data=>{
        if(!valid(data,id,today))throw Error("no current county response");
        if(active)setCurrent(data);
      })
      .catch(()=>{if(active)setCurrent({id,state:"unavailable",birds:[]})})
      .finally(()=>clearTimeout(timeout));
    return ()=>{active=false; clearTimeout(timeout); controller.abort()};
  },[id,today,bay,seed,retryCount,enabled]);
  const sample=bay ? {state:"ready",birds:bayBirds,notable:true,asOf:today} : seed ? initial :
    current?.id===id ? current : {state:"loading",birds:[]};
  return {...area,...sample,reload:()=>{setCurrent(null);retry(n=>n+1)}};
}
