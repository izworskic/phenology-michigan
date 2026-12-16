import {birdArea,countySample} from "./bird-areas.mjs";

// Server only. The visitor chooses from a fixed set of Michigan regions.
export async function readRegionBirds(id, now=new Date()) {
  const area=birdArea(id);
  if(!area)return null;
  const asOf=now.toLocaleDateString("en-CA",{timeZone:"America/Detroit"});
  const unavailable={id,asOf,state:"unavailable",birds:[]};
  const token=process.env.EBIRD_API_TOKEN;
  if(!token)return unavailable;
  try {
    const url="https://api.ebird.org/v2/data/obs/"+area.code+"/recent?back=10&maxResults=30&includeProvisional=false";
    const response=await fetch(url,{headers:{"X-eBirdApiToken":token,Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(4500)});
    if(!response.ok)return unavailable;
    return countySample(id, await response.json(),asOf) || unavailable;
  } catch {
    return unavailable;
  }
}
