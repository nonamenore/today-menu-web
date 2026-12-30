'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../dishes.js');
const E = require('../engine.js');

function rng(seed) { return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296; }
const counts = {荤菜:2, 素菜:1, 汤羹:1};
function checkMenu(menu, expected) {
    assert.equal(menu.length, Object.values(expected).reduce((a,b)=>a+b,0));
    assert.equal(new Set(menu.map(d=>d.id)).size,menu.length);
    for(const r of E.roles) assert.equal(menu.filter(d=>d.r===r).length,expected[r]||0);
    assert(menu.every(d=>D.includes(d)));
}

test('catalog: unique IDs and names, valid roles, all 8 cuisines, representative original dishes',()=>{
    assert(D.length>=1000);
    assert.equal(new Set(D.map(d=>d.id)).size,D.length);
    assert.equal(new Set(D.map(d=>d.n)).size,D.length);
    for(const d of D) { assert(d.n.trim()); assert(E.roles.includes(d.r)); assert(d.g); assert(d.m); assert(d.c.length); assert(d.c.every(c=>E.cuisines.includes(c))); assert.equal(typeof d.sp,'boolean'); }
    for(const cuisine of E.cuisines) assert(D.filter(d=>d.c.includes(cuisine)).length>=20,cuisine);
    for(const dish of ['鱼香肉丝','宫保鸡丁','麻婆豆腐','红烧排骨','番茄炒蛋','清蒸鲈鱼','玉米排骨汤','蛋炒饭','绿豆汤']) assert(D.some(d=>d.n===dish),dish);
});
test('exact counts and distinct dishes over 1,000 reproducible draws',()=>{
    const random=rng(42);
    for(let i=0;i<1000;i++){
        const expected={荤菜:Math.floor(random()*5),素菜:Math.floor(random()*4),汤羹:Math.floor(random()*3),主食:Math.floor(random()*2),甜品:Math.floor(random()*2)};
        if(!Object.values(expected).some(Boolean))expected.荤菜=1;
        checkMenu(E.draw(D,{counts:expected,rng:random}),expected);
    }
});
test('3 dishes & soup preset, no duplicate within meal',()=>checkMenu(E.draw(D,{counts}),counts));
test('search and filters intersect, not union',()=>{
    const f={role:'荤菜',group:'猪肉',method:'炒',q:'土豆',omit:'辣, 豆豉、木耳',mild:true};
    const a=E.filter(D,f);
    assert(a.length>0);
    assert(a.every(d=>d.r==='荤菜'&&d.g==='猪肉'&&d.m==='炒'&&d.n.includes('土豆')&&!d.sp&&!['辣','豆豉','木耳'].some(t=>d.n.includes(t))));
});
test('8 cuisine key values work individually',()=>{
    for(const c of E.cuisines) {
        const d=E.single(D,{cuisine:c});
        assert(d.c.includes(c), c);
    }
});
test('exclusion by dish name, blocked IDs and spicy tags',()=>{
    const excluded=E.filter(D,{omit:'鸡，鸭；鱼 蛋',mild:true,blocked:[1,2]});
    assert(excluded.length>0);
    assert(excluded.every(d=>!['鸡','鸭','鱼','蛋'].some(t=>d.n.includes(t))&&!d.sp&&![1,2].includes(d.id)));
});
test('custom counts and cuisine are respected, shortages never relax filters',()=>{
    for(const c of E.cuisines) {
        const expected=Object.fromEntries(E.roles.map(r=>[r,Math.min(2,E.filter(D,{role:r,cuisine:c}).length)]));
        const m=E.draw(D,{counts:expected,f:{cuisine:c}});
        checkMenu(m,expected);
        assert(m.every(d=>d.c.includes(c)));
    }
    assert.throws(()=>E.draw(D,{counts:{荤菜:2},f:{q:'不存在的菜名'}}),/请减少数量或放宽筛选/);
    assert.throws(()=>E.single(D,{q:'不存在的菜名'}),/没有符合条件/);
});
test('invalid count and malformed role rejected',()=>{
    for(const bad of [{},{荤菜:0},{荤菜:-1},{荤菜:10},{荤菜:1.5},{鱼:1},{荤菜:'1'}])assert.throws(()=>E.draw(D,{counts:bad}),/至少选一道/);
});
test('single reroll prioritizes fresh options; otherwise falls back to old dish',()=>{
    const a=E.filter(D,{q:'豆腐'});
    assert(a.length>2);
    const avoid=a.slice(0,-1).map(d=>d.id);
    assert.equal(E.single(D,{q:'豆腐'},avoid,rng(6)).id,a.at(-1).id);
    assert(a.includes(E.single(D,{q:'豆腐'},a.map(d=>d.id),rng(2))));
});
test('single slot swap preserves role and all other dishes, not mutating old menu',()=>{
    const r=rng(654);
    for(let i=0;i<100;i++){
        const menu=E.draw(D,{counts,rng:r});
        const ids=menu.map(d=>d.id);
        const at=i%menu.length;
        const out=E.swap(D,menu,at,{},[],r);
        assert.notEqual(out[at].id,menu[at].id);
        assert.equal(out[at].r,menu[at].r);
        assert.deepEqual(menu.map(d=>d.id),ids);
        out.forEach((d,j)=>{if(j!==at)assert.equal(d.id,ids[j])});
        checkMenu(out,counts);
    }
});
test('swap fails without replacing the original dish when no alternative meets restrictions',()=>{
    const menu=E.draw(D,{counts});
    assert.throws(()=>E.swap(D,menu,0,{q:'不存在'}),/原菜单已保留/);
    assert.throws(()=>E.swap(D,menu,50),/不在当前菜单/);
});
