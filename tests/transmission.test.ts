import test from 'node:test'
import assert from 'node:assert/strict'
import {Car} from '../packages/vehicle-physics/index.ts'
test('short shifting trades wheel torque for gearing',()=>{
 const a=new Car(),b=new Car()
 for(let n=0;n<160;n++){if(n%30===0)b.shift(1);for(const c of [a,b])c.step(0,true,false,false)}
 assert.ok(a.speed>b.speed*1.2)
})
test('neutral, reverse lock and stall protection',()=>{
 const c=new Car();c.command('neutral');for(let i=0;i<60;i++)c.step(0,true,false);assert.equal(c.speed,0)
 c.command('reverse');for(let i=0;i<120;i++)c.step(0,true,false);assert.ok(c.z<0);c.command('drive');assert.equal(c.gear,-1)
})
test('eight forward gears, cut, limiter and overrev protection',()=>{
 const c=new Car()
 for(let i=1;i<8;i++){c.shift(1);assert.ok(c.cut>0);for(let j=0;j<30;j++)c.step(0,false,false,false)}
 assert.equal(c.gear,8);c.speed=90;c.shift(-1);assert.equal(c.gear,8)
 c.speed=95;c.step(0,true,false,false);assert.ok(c.speed<95)
})
