import {readRegionBirds} from "../../lib/region-birds.mjs";

export default async function handler(req,res) {
  res.setHeader("X-Robots-Tag","noindex, nofollow");
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="GET"){
    res.setHeader("Allow","GET");
    return res.status(405).json({error:"GET only"});
  }
  const sample=await readRegionBirds(req.query.region);
  if(!sample)return res.status(400).json({error:"Choose a listed Michigan area."});
  if(sample.state==="unavailable") return res.status(503).json(sample);
  res.setHeader("Cache-Control","public, s-maxage=1800, stale-while-revalidate=600");
  return res.status(200).json(sample);
}
