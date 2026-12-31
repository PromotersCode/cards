const fail = message => { throw Object.assign(new Error(message), {isUser:true, status:400}); };
const key = name => String(name || '').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
const contains = (p,id) => p.bundle?.some(i=>i.id===id);

function validate(p,id,products) {
  const parent = products.find(x=>contains(x,id));
  if (parent && (!p || !p.price || p.bundle?.length))
    fail('המוצר כלול בבאנדל ״'+parent.name+'״. הסירו אותו מהבאנדל תחילה.');
  if (!p) return;
  if (products.some(x=>x.id!==id && (x.bundle?.length || p.bundle?.length) && key(x.name)===key(p.name)))
    fail('שם הבאנדל חייב להיות ייחודי בחנות');
  if (p.bundle == null) return;
  if (!Array.isArray(p.bundle) || p.bundle.length<2 || !p.price || (p.sale_price!=null && p.sale_price<=0))
    fail('לבאנדל דרושים לפחות שני מוצרים שונים ומחיר חיובי');
  const seen=new Set();
  p.bundle=p.bundle.map(part=>{
    const child=products.find(x=>x.id===part?.id);
    if(!child || child.id===id || child.bundle?.length || !child.price || seen.has(child.id))
      fail('בחרו מוצרים רגילים בתשלום ללא כפילויות');
    if(!Number.isInteger(part.qty)||part.qty<1||part.qty>99)fail('כמות מכל מוצר צריכה להיות בין 1 ל־99');
    seen.add(child.id);
    return {id:child.id,qty:part.qty};
  });
  p.stock=0;
}

function resolve(p,catalog) {
  if(!p?.bundle?.length)return p;
  let stock=Infinity;
  const unavailable=[];
  const componentImages=new Set();
  const bundle=p.bundle.map(({id,qty})=>{
    const child=catalog.get(id);
    const available=child?.active && child.price && !child.bundle?.length;
    if(child?.active){
      for(const url of [child.image,...(child.images||[])])if(url)componentImages.add(url);
    }
    const units=available ? Math.floor((child.stock||0)/qty) : 0;
    if(!units)unavailable.push(available?child.name:'מוצר שאינו זמין');
    stock=Math.min(stock,units);
    return {id,qty,name:child?.active?child.name:'מוצר שאינו זמין'};
  });
  return {...p,stock,bundle,componentImages:[...componentImages],stockReason:unavailable.length?'חסר במארז: '+unavailable.join(', '):''};
}

// Use the composition captured at checkout, even if the bundle was edited later.
function quantities(lines){
  const result=new Map();
  for(const line of lines){
    if(line.digital || line.sub_value || line.bonus)continue;
    const parts=line.bundle?.length ? line.bundle : [{id:line.productId||line.product_id,qty:1}];
    for(const part of parts) result.set(part.id,(result.get(part.id)||0)+part.qty*line.qty);
  }
  return result;
}
module.exports={validate,resolve,quantities};
