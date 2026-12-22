// Run against a local production build with playwright-core and leaflet on NODE_PATH.
// Fixtures make wrong-region results distinguishable even when real species overlap.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const BASE=process.env.BASE||"http://localhost:3000";
const origin=new URL(BASE).origin;
if(!["localhost","127.0.0.1"].includes(new URL(BASE).hostname))throw Error("Use a local build");
const index=require("../data/michigan-phenophase-archive-index.json");
const archive=require("../data/michigan-phenophase-archive/2026.json");
const asOf=new Date().toLocaleDateString("en-CA",{timeZone:"America/Detroit"});

async function check(browser,width){
  const page=await browser.newPage({viewport:{width,height:860},hasTouch:width<600,reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  let release, failed=false;
  const slow=new Promise(resolve=>{release=resolve});
  await page.route("**/*",async route=>{
    const u=new URL(route.request().url());
    if(u.hostname==="unpkg.com" && /\/leaflet\.(css|js)$/.test(u.pathname)){
      return route.fulfill({path:require.resolve("leaflet/dist/"+u.pathname.split("/").pop())});
    }
    if(u.origin!==origin)return route.abort();
    if(u.pathname==="/api/phenophase-history")return route.fulfill({json:u.searchParams.has("year")?archive:index});
    if(u.pathname!=="/api/region-birds")return route.continue();
    const id=u.searchParams.get("region");
    if(id==="marquette")await slow;
    if(id==="lansing"&&!failed){failed=true;return route.fulfill({status:503,json:{}});}
    const birds=id==="gaylord"?[]:[{name:id+" bird",date:asOf}];
    await route.fulfill({json:{id,asOf,birds,state:birds.length?"ready":"empty"}}).catch(e=>{
      if(id!=="marquette")throw e; // Requests for the previous region may be aborted.
    });
  });
  await page.goto(BASE,{waitUntil:"domcontentloaded",timeout:45000});
  await page.waitForFunction(()=>window.next?.router?.isReady);
  const btn=name=>page.getByRole("button",{name,exact:true});
  const guide=page.getByLabel("Field guide region");
  const panel=page.locator(".rg-dispatch");
  const body=panel.locator(".rg-birds");
  const map=page.locator("#nygeo-region");
  const chart=page.locator(".nytm-comparison select");
  const selectPin=async name=>{
    const el=page.locator(".nygeo-pin b").filter({hasText:name});
    if(width<600)await el.tap();else await el.click();
  };
  const checkBird=async id=>{
    await body.getByText(id+" bird",{exact:true}).waitFor();
    assert.equal(await guide.inputValue(),id);
    assert.equal(await body.locator("time").first().getAttribute("datetime"),asOf);
    assert.equal(await page.locator(".rg-life .rg-birds strong").first().textContent(),id+" bird");
  };
  await page.locator(".rg-dispatch .rg-whole > summary").click();
  await btn("Life").click();
  const req=page.waitForRequest(r=>r.url().endsWith("region=marquette"));
  await guide.selectOption("marquette");
  await req;
  assert.equal(await body.locator("li").count(),0);
  await guide.selectOption("detroit");
  await checkBird("detroit");
  release();
  assert.equal(await panel.locator(".rg-whole").getAttribute("open"),null);
  await btn("Region map").click();
  await page.locator(".nygeo-pin").first().waitFor();
  assert.equal(await map.inputValue(),"detroit");
  assert.equal(await page.locator(".nygeo-pin b").count(),9);
  await selectPin("Keweenaw");
  await checkBird("houghton");
  assert.equal(await map.inputValue(),"houghton");
  assert.match(await body.innerText(),/Houghton County/);
  assert.match(await page.locator(".nygeo-summary").innerText(),/Keweenaw/);
  assert.doesNotMatch(await panel.innerText(),/detroit bird|marquette bird/i);
  assert.equal(new URL(page.url()).searchParams.get("region"),"houghton");
  await map.selectOption("gaylord");
  await body.getByText(/bird reports reached this page/).waitFor();
  assert.equal(await body.locator("li").count(),0);
  await map.selectOption("lansing");
  await body.getByRole("button",{name:"Try again"}).click();
  await checkBird("lansing");
  // Rapid taps on different named labels must not trigger a map double-tap zoom.
  for(const [name,id] of [["Detroit","detroit"],["Kalamazoo","kalamazoo"],
    ["Grand Rapids","grand-rapids"],["Lansing","lansing"],["Bay City","saginaw-bay"],
    ["Traverse City","traverse-city"],["Gaylord","gaylord"],["Marquette","marquette"],["Keweenaw","houghton"]]){
    await selectPin(name);
    assert.equal(await guide.inputValue(),id);
    assert.equal(await map.inputValue(),id);
    assert.equal(await page.locator(".nygeo-pin.selected b").innerText(),name);
  }
  const question=await page.locator(".al-map-note").innerText();
  await page.locator('.nygeo-marker-wrap[data-region="lansing"]').press("Enter");
  assert.notEqual(await page.locator(".al-map-note").innerText(),question);
  await checkBird("lansing");
  await btn("Turn back the calendar").click();
  await page.locator(".nytm .nygeo-pin").first().waitFor();
  assert.equal(await chart.inputValue(),"lansing");
  await selectPin("Keweenaw");
  assert.equal(await chart.inputValue(),"houghton");
  assert.match(await page.locator(".nytm-comparison").innerText(),/Keweenaw/);
  await page.getByLabel("Previous entry").click();
  assert.equal(await chart.inputValue(),"houghton");
  await chart.selectOption("marquette");
  assert.equal(await map.inputValue(),"marquette");
  await btn("List").click();
  await checkBird("lansing");
  await btn("Next on the calendar").click();
  await panel.locator(".ny-next-grid").waitFor();
  await btn("Compare regions").click();
  await panel.locator("#ny-regions").waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const time=page.getByLabel("Field guide time");
  const regions=await guide.locator("option").evaluateAll(options=>options.map(o=>o.value));
  const titles=new Set(), plates=new Set();
  for(const month of ["December","April","July","October"]){
    await time.selectOption(month);
    for(const id of regions){
      await guide.selectOption(id);
      const art=await page.locator(".al-crop img").evaluate(async img=>{
        await img.decode();
        const css=getComputedStyle(img);
        return [img.currentSrc,css.getPropertyValue("--row"),css.getPropertyValue("--col")].join("/");
      });
      plates.add(art);
      titles.add(await page.locator("#al-title").innerText());
      const action=page.locator(".al-page .fw-cta");
      assert.ok(await action.isVisible());
      if(await action.evaluate(el=>el.tagName==="SUMMARY")){
        await action.click();
        assert.ok(await page.locator(".al-leaf p").isVisible());
      }else{
        const href=await action.getAttribute("href");
        assert.ok(href && href!=="#turning-year",id+" "+month);
        if(month==="April" && id==="gaylord")assert.match(href,/region=northeast&guide=gaylord.April/);
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,id+" "+month);
    }
  }
  assert.equal(titles.size,36);
  assert.equal(plates.size,36);
  await time.selectOption("next");
  await btn("Back to this week").click();
  assert.equal(await time.inputValue(),"now");
  await guide.selectOption("detroit");
  await checkBird("detroit");
  console.log("PASS 36 distinct illustrations and essays, local actions and return to this week at",width);
  // Changing months within the same document can reuse a decoded winter
  // sheet without requesting it again. Start a fresh document and prove
  // that the browser really encountered a blocked response before checking.
  await page.goto("about:blank");
  let blocked=false;
  await page.route("**/almanac/winter.webp",r=>{blocked=true;return r.abort();});
  await page.goto(BASE+"/?region=detroit&period=December",{waitUntil:"load",timeout:45000});
  await page.waitForFunction(()=>window.next?.router?.isReady);
  assert.ok(blocked,"The winter illustration request was intercepted");
  await page.locator(".al-plate").waitFor({state:"detached"});
  assert.ok(await page.locator("#al-title").isVisible());
  assert.ok(await page.locator(".fw-cta").isVisible());
  await page.locator(".fw-cta").click({timeout:45000});
  const berry=page.locator(".nytm-berry");
  for (const day of [16,15,14,13]){
    await berry.getByText(new RegExp("page says December "+day)).waitFor();
    assert.equal(await berry.locator("time").getAttribute("datetime"),"2026-12-11");
    if(day>13)await berry.locator("button").click();
  }
  console.log("PASS missing illustration and December archive through the real Detroit link at",width);
  assert.deepEqual(errors,[]);
  console.log("PASS guide, slow switch, Life, pins, empty, retry, archive, calendar and comparison at",width);
  await page.close();
}
async function checkWeekly(browser,width){
  const page=await browser.newPage({viewport:{width,height:880},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  let block=false,blocked=false,stale=false;
  const day="2026-12-16";
  // Start from a fixed planning month. Pin only the reporting date for the
  // transition to This week, so this regression still runs in summer.
  await page.route("**/*",async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin)return route.abort();
    if(u.pathname==="/"){
      const response=await route.fetch({timeout:45000});
      const body=(await response.text()).replace(/(<script id="__NEXT_DATA__"[^>]*>)(.*?)(<\/script>)/s,(_,start,json,end)=>{
        const data=JSON.parse(json);
        data.props.pageProps.firstFreeze.asOf=day;
        return start+JSON.stringify(data).replace(/</g,"\\u003c")+end;
      });
      return route.fulfill({response,body});
    }
    if(u.pathname==="/api/region-birds"){
      const id=u.searchParams.get("region");
      const birds=["Blue Jay","American Crow","Canada Goose","Black-capped Chickadee"].map((name,i)=>
        ({name,date:i===3?(stale?"2026-12-08":"2026-12-15"):day}));
      return route.fulfill({json:{id,asOf:day,birds,state:"ready"}});
    }
    if(block && u.pathname.endsWith("black-capped-chickadee.webp")){
      blocked=true;
      return route.abort();
    }
    return route.continue();
  });
  const time=page.getByLabel("Field guide time");
  const region=page.getByLabel("Field guide region");
  const load=async()=>{
    await page.goto(BASE+"/?region=houghton&period=December",{waitUntil:"load",timeout:45000});
    await page.waitForFunction(()=>window.next?.router?.isReady);
    assert.equal(await page.locator("#al-title").textContent(),"Where the duck went");
    await time.selectOption("now");
  };
  await load();
  const plate=page.locator(".al-weekly");
  await plate.waitFor();
  await plate.locator("img").evaluate(img=>img.decode());
  assert.equal(await plate.locator("time").getAttribute("datetime"),"2026-12-15");
  assert.match(await plate.locator("figcaption").textContent(),/Houghton County/);
  assert.equal(await page.locator(".al-eyebrow").textContent(),"Winter · From the field");
  assert.equal(await page.locator("#al-title").textContent(),"A table for one seed");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  if(process.env.SHOTS){
    require("node:fs").mkdirSync(process.env.SHOTS,{recursive:true});
    await page.locator("#field-week").screenshot({path:process.env.SHOTS+"/weekly-"+width+".png",animations:"disabled"});
  }
  await page.locator(".al-switch").click();
  assert.equal(await page.locator("#al-title").textContent(),"Where the duck went");
  await page.locator(".al-switch").click();
  await page.locator(".al-page .fw-cta").click();
  assert.ok(await page.locator(".rg-dispatch .rg-birds strong").filter({hasText:"Black-capped Chickadee"}).first().isVisible());
  await region.selectOption("gaylord");
  await page.locator(".rg-dispatch .rg-birds strong").last().waitFor({state:"attached"});
  assert.equal(await plate.count(),0);
  stale=true;
  await region.selectOption("houghton");
  await page.locator('.rg-dispatch .rg-birds time[datetime="2026-12-08"]').waitFor({state:"attached"});
  assert.equal(await plate.count(),0);
  stale=false;
  block=true;
  await page.goto("about:blank");
  await load();
  await page.waitForFunction(()=>document.querySelector('.rg-dispatch .rg-birds strong'));
  await page.locator(".al-page img[src*=winter]").waitFor();
  await page.locator(".al-switch").waitFor({state:"detached"});
  assert.ok(blocked);
  assert.equal(await page.locator("#al-title").textContent(),"Where the duck went");
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("PASS dated drawing, county switch, essay return, list, stale and missing plate at",width);
}
async function checkGallery(browser,width) {
  const page=await browser.newPage({viewport:{width,height:860},javaScriptEnabled:false});
  await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const res=await page.goto(BASE+"/illustrations");
  assert.equal(res.status(),200);
  const count=36+require("../data/field-illustrations/library.json").length;
  assert.equal(await page.locator("main figure img").count(),count);
  assert.equal(await page.locator("main figure small").filter({hasText:"Chris Izworski"}).count(),count);
  assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"),"https://phenology.chrisizworski.com/illustrations");
  const items=JSON.parse((await page.locator('script[type="application/ld+json"]').allTextContents()).find(s=>s.includes("ImageGallery")))["@graph"][1].image;
  const locations=await page.locator("main figure img").evaluateAll(async images=>Promise.all(images.map(async img=>{
    img.loading="eager";
    await img.decode();
    return img.getAttribute("src");
  })));
  assert.deepEqual(locations.map(path=>"https://phenology.chrisizworski.com"+path).sort(),items.map(i=>i.contentUrl).sort());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const map=await page.request.get(BASE+"/sitemap.xml");
  const xml=await map.text();
  for(const i of items)assert.ok(xml.includes("<image:loc>"+i.contentUrl+"</image:loc>"));
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+"/illustrations-"+width+".png"});
  await page.close();
  console.log("PASS gallery without JS, all images decoded, credits, sitemap and width",width);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||"/usr/bin/google-chrome",headless:true});
  try{for(const width of [1440,390]){await checkGallery(browser,width);await check(browser,width);await checkWeekly(browser,width);}}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
