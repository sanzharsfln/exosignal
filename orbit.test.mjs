import assert from 'node:assert/strict';
import { blockedLight } from './orbit-math.mjs';
assert.equal(blockedLight(0,90,.16),0);
assert.equal(blockedLight(.5,65,.16),0);
assert.ok(blockedLight(.5,90,.16)>blockedLight(.48,90,.16));
for(let i=0;i<=100;i++){
 const phase=i/100, value=blockedLight(phase,90,.16);
 assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
 assert.ok(Math.abs(value-blockedLight(1-phase,90,.16))<1e-10);
}
console.log('Transit curve: symmetry, rounded minimum, no-transit geometry and finite flux passed.');
