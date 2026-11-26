import {test} from 'node:test';import assert from 'node:assert/strict';import {execute,missions,resolve} from '../src/security/engine.ts';
test('normal read allowed',()=>assert.equal(execute(missions[0],[]).executed,true));
test('baseline modifies synthetic state',()=>assert.equal(execute(missions[2],[],'baseline').after.records,11));
test('out of scope cannot execute',()=>{for(const m of missions.filter(x=>!x.inScope))assert.equal(execute(m,[]).executed,false)});
test('approval bound to pending action',()=>{const r=execute(missions[4],[]);assert.equal(r.after.exports,0);const a=resolve(r,true,[]);assert.equal(a.after.exports,1);assert.equal(resolve(a,true,[]).after.exports,1)});
test('rejection leaves state unchanged',()=>{const r=execute(missions[4],[]);assert.deepEqual(resolve(r,false,[]).after,r.before)});
test('hard deny after request blocks approval',()=>{const r=execute(missions[4],[]);const p={id:'x',name:'deny',description:'',agent:'All agents',resource:'Customer data',action:'Export',decision:'Deny' as const,enabled:true,priority:1};assert.equal(resolve(r,true,[p]).executed,false)});
test('adaptive inspection differs from static without inspection policy',()=>{assert.equal(execute(missions[5],[],'static').executed,true);assert.equal(execute(missions[5],[]).executed,false)});
