import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { servicePose, handoff, wheelTravel } from "../packages/game-engine/service.ts";

test("wheel service does not engage the guns until full lift", () => {
  const phases = new Set<string>();
  for (let i = 0; i <= 600; i++) {
    const t = i / 120;
    const { phase, lift } = servicePose(t);
    phases.add(phase);
    if (["Engage", "Torque check", "Withdraw"].includes(phase))
      assert.equal(lift, 0.1);
    assert.ok(lift >= 0 && lift <= 0.1);
  }
  assert.equal(servicePose(5).lift, 0);
  assert.equal(phases.size, 6);
});
test("crew asset contains skin, bones and tool animation", () => {
  const b = readFileSync("apps/client/public/models/Operator.glb");
  const gltf = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  assert.equal(gltf.skins[0].joints.length, 7);
  const clip = gltf.animations[0];
  assert.ok(clip.channels.some((c:any)=>gltf.nodes[c.target.node].name==="Helmet"&&c.target.path==="rotation"));
  assert.ok(
    clip.channels.some(
      (c: any) =>
        gltf.nodes[c.target.node].name === "Tool" &&
        c.target.path === "translation",
    ),
  );
});

test('wheel handoff separates old and new sets before lowering',()=>{
 for(let frame=0;frame<=408;frame++){
   const t=frame/120,old=handoff(t,false),fresh=handoff(t,true)
   assert.ok(Math.hypot(old.out-fresh.out,old.along-fresh.along)>.72)
   if(t<=.72)assert.equal(wheelTravel(t,false),0)
   if(t>=2.22)assert.equal(wheelTravel(t,true),0)
   if(t>.72&&t<2.22)assert.equal(servicePose(t*5/3.4).lift,.1)
 }
})
test('both car budgets contain four complete wheel assemblies',()=>{
 for(const budget of ['hero','mobile']){
   const b=readFileSync('apps/client/public/models/AV01-'+budget+'.glb')
   const nodes=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12))).nodes
   for(const corner of ['FL','FR','RL','RR'])for(const component of ['Wheel','Slick','Wet'])
     assert.ok(nodes.some((n:any)=>n.name?.startsWith(component+corner)),budget+component+corner)
 }
})

test('waiting rigs have legs, tracked boots and the ready action',()=>{
 for(const role of ['Operator','Handler']){
   const bytes=readFileSync('apps/client/public/models/Ready'+role+'.glb')
   const asset=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
   assert.equal(asset.skins[0].joints.length,13)
   for(const part of ['Boot1','Boot-1','Thigh1','Shin-1','Helmet','Tool']){
     assert.ok(asset.animations[0].channels.some((ch:any)=>asset.nodes[ch.target.node].name===part))
   }
 }
})
