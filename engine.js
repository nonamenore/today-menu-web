/* Deterministic when a PRNG is supplied; never silently widens restrictions. */
const MenuEngine=(()=>{
const roles=['荤菜','素菜','汤羹','主食','甜品'], cuisines=['家常','川菜','鲁菜','粤菜','苏菜','浙菜','闽菜','湘菜','徽菜'];
function filter(all,f={}){
 const terms=(f.omit||'').split(/[，,、;；\s]+/).filter(Boolean);
 const q=(f.q||'').trim().toLowerCase();
 return all.filter(d=>(!f.role||d.r===f.role)&&(!f.cuisine||d.c.includes(f.cuisine))&&(!f.group||d.g===f.group)&&(!f.method||d.m===f.method)&&(!f.mild||!d.sp)&&!terms.some(x=>d.n.includes(x))&&!(f.blocked||[]).includes(d.id)&&(!q||[d.n,d.g,d.r,d.m,...d.c].join('/').toLowerCase().includes(q)));
}
function shuffle(list,rng){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;}
function poolPick(cands,k,avoid,rng){ const fresh=cands.filter(d=>!avoid.includes(d.id));const old=cands.filter(d=>avoid.includes(d.id));return [...shuffle(fresh,rng),...shuffle(old,rng)].slice(0,k);}
function draw(all,{counts,f={},avoid=[],rng=Math.random}){
 if(!counts||!Object.keys(counts).length||Object.keys(counts).some(k=>!roles.includes(k))||Object.values(counts).some(v=>!Number.isInteger(v)||v<0||v>9)||Object.values(counts).reduce((a,b)=>a+b,0)<1)throw Error('至少选一道菜，各类数量须为 0–9。');
 const result=[];
 for(const role of roles){const n=counts[role]||0;if(!n)continue;const a=filter(all,{...f,role});if(a.length<n)throw Error('当前条件下'+role+'只有 '+a.length+' 道，不能抽 '+n+' 道。请减少数量或放宽筛选。');result.push(...poolPick(a,n,avoid,rng));}
 return result;
}
function single(all,f={},avoid=[],rng=Math.random){const a=filter(all,f);if(!a.length)throw Error('没有符合条件的菜。试试其他菜系，或减少排除词。');return poolPick(a,1,avoid,rng)[0];}
function swap(all,menu,idx,f={},avoid=[],rng=Math.random){
 if(!menu[idx])throw Error('这道菜不在当前菜单。');
 const a=filter(all,{...f,role:menu[idx].r}).filter(d=>!menu.some(x=>x.id===d.id));
 if(!a.length)throw Error('这一类没有其他符合条件的菜，原菜单已保留。');
 const out=menu.slice();out[idx]=poolPick(a,1,avoid,rng)[0];return out;
}
return {filter,draw,single,swap,roles,cuisines};
})();if(typeof module!=='undefined')module.exports=MenuEngine;