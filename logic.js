// Ngoáy Tai Chú Tư: dữ liệu và luật chơi (không đụng DOM, không đụng 3D)
export const MM_PER_UNIT = 3.5;

export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}

// Các loại ráy (tên riêng của game)
// hard: cần dầu bao nhiêu mới mềm; stick: độ bám tường ban đầu; stretch: kéo dãn được bao xa;
// brittle: dễ vỡ vụn khi cạo/giật; wet: hút được bằng ống hút
export const WAX = [
  {id:'banhtrang', name:'Vảy bánh tráng', note:'Mỏng, khô, giòn rụm. Cạo nhẹ là bong.', color:0xE2C98A, rough:.92, coat:0, hard:.2, stick:.55, stretch:.18, brittle:.9, wet:0, flat:.22, rare:1},
  {id:'matong',    name:'Mật ong rừng',   note:'Ướt, dẻo, óng ánh. Hút từ từ là sạch.',  color:0xB06A1E, rough:.16, coat:1,  hard:.1, stick:.6, stretch:.9, brittle:.05, wet:1, flat:.5, rare:1},
  {id:'keokeo',    name:'Kẹo kéo',        note:'Dẻo quẹo. Nhỏ dầu rồi kéo thật chậm sẽ ra sợi dài.', color:0xCFA265, rough:.5, coat:.35, hard:.45, stick:.75, stretch:1.6, brittle:.15, wet:.3, flat:.55, rare:1},
  {id:'hattieu',   name:'Hạt tiêu',       note:'Lấm tấm vụn đen. Ống hút là bạn thân.', color:0x4E3824, rough:.85, coat:0, hard:.2, stick:.4, stretch:.1, brittle:1, wet:.2, flat:.7, rare:1},
  {id:'cucthan',   name:'Cục than',       note:'Cứng như đá. Phải ngâm dầu cho kỹ.', color:0x3A2A1D, rough:.55, coat:.3, hard:1, stick:1, stretch:.35, brittle:.5, wet:0, flat:.85, rare:2},
  {id:'chabong',   name:'Chà bông',       note:'Xơ xơ, bông bông. Gắp một phát là ra.', color:0xB9905E, rough:1, coat:0, hard:.15, stick:.35, stretch:.5, brittle:.3, wet:0, flat:.6, rare:2},
  {id:'sapong',    name:'Sáp ong vàng',   note:'Hiếm lắm. Ai lấy nguyên miếng là có hên.', color:0xF0B42C, rough:.22, coat:1, hard:.6, stick:.8, stretch:1.1, brittle:.1, wet:.4, flat:.6, rare:3},
];
export const waxById = Object.fromEntries(WAX.map(w=>[w.id,w]));

const NAMES = [
  ['Chú Sáu','chạy xe ôm 20 năm, bụi đường đầy tai'],
  ['Cô Ba','bán chè đầu hẻm, ngồi bếp than cả ngày'],
  ['Anh Tí','shipper, đội nón bảo hiểm từ sáng tới tối'],
  ['Bà Tư','bán vé số, nghe hơi lùng bùng'],
  ['Cậu Bin','sinh viên, đeo tai nghe 12 tiếng một ngày'],
  ['Chị Hai','thợ may, tai ngứa mà bận quá chưa ngoáy'],
  ['Ông Bảy','câu cá ngoài sông, gió lùa vô tai'],
  ['Anh Lâm','thợ hồ, bụi xi măng bay tứ tung'],
  ['Cô Út','bán bánh mì, dậy từ 4 giờ sáng'],
  ['Chú Năm','chơi cây kiểng, thích ngồi ghế đỏ tán dóc'],
];

// Khách thứ n (bắt đầu từ 1). Càng về sau càng khó và nhột hơn.
export function makeCustomer(n, seed=7){
  const r = rng(n*9973+seed);
  const [name, story] = NAMES[(n-1)%NAMES.length];
  const lvl = Math.min(1, (n-1)/8);
  const pool = WAX.filter(w=>w.rare===1 || (w.rare===2 && n>=2) || (w.rare===3 && n>=4));
  const count = 4 + Math.floor(r()*3) + Math.round(lvl*3);
  const pieces = [];
  // chọn 2–3 loại chủ đạo cho khách này
  const main = [];
  while(main.length < 2+(r()<.5?1:0)){
    let w = pool[Math.floor(r()*pool.length)];
    if(w.rare===3 && r()<.75) continue;
    if(!main.includes(w)) main.push(w);
  }
  for(let i=0;i<count;i++){
    const w = main[Math.floor(r()*main.length)];
    pieces.push({
      type:w.id,
      t: .14 + r()*.72,           // vị trí dọc ống tai 0 (miệng) → 1 (màng nhĩ)
      a: r()*Math.PI*2,           // góc quanh thành ống
      size: (.16 + r()*.2) * (w.id==='hattieu'?.7:1) * (1+lvl*.25),
      len: 1.2 + r()*1.4,         // dài theo chiều ống
    });
  }
  return { n, name, story, ticklish: .7 + lvl*.6 + r()*.2, crumbs: 18 + Math.floor(r()*20 + lvl*25), pieces, seed:n*31+seed };
}

// Bám tường hiện tại và khoảng phải kéo để bong, tính theo độ mềm (0..1) và độ lỏng (0..1)
export function detachDist(w, soft, loose){
  const stick = w.stick * (1 - .75*soft*(w.hard>.5?1:.85)) * (1 - .8*loose);
  return .05 + stick * .9;
}
// Kéo quá khoảng này thì đứt. Kéo nhanh thì đứt sớm.
export function tearDist(w, soft, speed){
  const base = .14 + w.stretch * (.25 + .75*soft) * .9;
  const jerk = Math.max(0, speed - 1.2) * .22;
  return Math.max(.06, base - jerk) * (w.hard>.8 && soft<.5 ? .45 : 1);
}

export function grade(clean, form){
  const s = clean*.7 + form*.3;
  const stars = s>=.92?3:s>=.75?2:s>=.5?1:0;
  const title = stars===3?'Tay nghề thợ cả':stars===2?'Ngoáy có nghề':stars===1?'Tạm được, khách cười trừ':'Khách xin về';
  return { score: Math.round(s*100), stars, title };
}

export function shareText(c, res){
  const st = '★'.repeat(res.stars)+'☆'.repeat(3-res.stars);
  return `Ngoáy Tai Chú Tư · Khách #${c.n} ${c.name}\n${st} ${res.title}\nSạch ${res.clean}% · Nguyên miếng ${res.form}% · Dài nhất ${res.longest} mm`;
}
