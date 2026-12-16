// One named county per regional reference center, plus the two other counties
// used by the First Freeze shore destinations. These are not pin sightings.
// County FIPS https://www.weather.gov/media/pimar/FIPS/mi_cnty.pdf
const areas = {
  detroit: ["Wayne", "163"],
  kalamazoo: ["Kalamazoo", "077"],
  "grand-rapids": ["Kent", "081"],
  lansing: ["Ingham", "065"],
  "saginaw-bay": ["Bay", "017"],
  "traverse-city": ["Grand Traverse", "055"],
  gaylord: ["Otsego", "137"],
  marquette: ["Marquette", "103"],
  houghton: ["Houghton", "061"],
  "fish-point": ["Tuscola", "157"],
  ferguson: ["Saginaw", "145"],
};

export function birdArea(id){
  if (typeof id !== "string" || !Object.hasOwn(areas,id)) return null;
  const [name,code] = areas[id];
  return {id, county:name+" County",code:"US-MI-"+code,link:"https://ebird.org/region/US-MI-"+code+"/recent"};
}
export function recentDay(day,today){
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const ms=Date.parse(day);
  const age=(Date.parse(today)-ms)/86400000;
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10)===day && age>=0 && age<=10;
}
export function countySample(id,entries,today){
  const area=birdArea(id);
  if (!area || !Array.isArray(entries)) return null;
  const eligible=entries.flatMap(item=>{
    if(item?.obsValid!==true || item.locationPrivate===true || typeof item.comName!=="string" ||
       (item.subnational2Code && item.subnational2Code!==area.code) || typeof item.obsDt!=="string") return [];
    const date=item.obsDt.split(/[ T]/)[0], name=item.comName.trim();
    if(!recentDay(date,today)||!name||name.length>100)return [];
    // Never send checklist IDs, observer names or exact locations to the browser.
    return [{name,date}];
  }).sort((a,b)=>b.date.localeCompare(a.date));
  const seen=new Set();
  const birds=eligible.filter(b=>!seen.has(b.name)&&seen.add(b.name)).slice(0,6);
  return {id,asOf:today,state:birds.length?"ready":"empty",birds};
}
