import {makeCustomer, detachDist, tearDist, waxById, grade, shareText, WAX} from './logic.js';
let ok=0, bad=0; const t=(c,m)=>{c?ok++:(bad++,console.log('FAIL',m))};
for(let n=1;n<=30;n++){const c=makeCustomer(n);t(c.pieces.length>=4&&c.pieces.length<=10,'count '+n);
  for(const p of c.pieces){t(waxById[p.type],'type');t(p.t>.1&&p.t<.9,'t')}
  t(makeCustomer(n).pieces[0].a===c.pieces[0].a,'deterministic')}
// mọi loại đều lấy nguyên miếng được nếu đủ dầu, đủ lỏng, kéo chậm
for(const w of WAX){const d=detachDist(w,1,1), e=tearDist(w,1,.3); t(d<e, 'winnable '+w.id+' '+d.toFixed(2)+' '+e.toFixed(2))}
// cục than chưa ngâm dầu thì kéo là đứt
{const w=waxById.cucthan; t(detachDist(w,0,0)>tearDist(w,0,.3),'than cứng')}
// kéo giật thì dễ đứt hơn
t(tearDist(waxById.keokeo,1,4)<tearDist(waxById.keokeo,1,.3),'jerk');
t(grade(1,1).stars===3 && grade(.3,0).stars===0,'grade');
t(shareText(makeCustomer(1),{stars:2,title:'x',clean:90,form:50,longest:12}).includes('12 mm'),'share');
console.log(ok,'ok',bad,'fail'); process.exit(bad?1:0);
