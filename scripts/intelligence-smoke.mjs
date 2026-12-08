import assert from "node:assert/strict";
const base=process.env.VEYRA_SMOKE_URL||"http://localhost:3000";
const post=body=>fetch(base+"/api/intelligence",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
assert.equal((await post({question:"Explain"})).status,400);
const m=(await (await fetch(base+"/api/markets")).json()).markets[0];
const e={title:m.title,summary:m.title,source:m.provenance.source,observedAt:m.provenance.observedAt,network:m.provenance.network,quality:"partial",risks:[],observations:["Marginal YES price "+m.yesPrice],supporting:[],opposing:[],events:[m.expiry],missing:["External news unavailable."]};
const r=await post({question:"What is missing?",evidence:e});assert.equal(r.status,200);const a=await r.json();assert.ok(a.answer&&a.mode&&a.analyzedAt);assert.equal(a.evidence.title,m.title);console.log(a.mode,m.title,a.answer);
