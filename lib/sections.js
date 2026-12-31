const SECTIONS = [
  { id:'cards', name:'משחקי קלפים', short:'משחקי קלפים', page:'/category/cards' },
  { id:'epoxy', name:'מזוזות', short:'מזוזות', page:'/mezuzot.html' },
  { id:'portraits', name:'דיוקנאות רבנים', short:'דיוקנאות רבנים', page:'/category/portraits' }
];
const MAIN='cards';
const validSection=(id,list=SECTIONS)=>list.some(s=>s.id===id);
const sectionOf=p=>validSection(p.section)||/^cat-[a-f0-9]{16}$/.test(p.section)?p.section:MAIN;
const merge=data=>[...SECTIONS,...(data?.items||[])];
async function listSections(){
 return merge(await require('./store').getSettings('shopSections'));
}
async function addSection(value){
 const {db,col}=require('./store');
 const name=typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/g,' '):'';
 const fail=message=>{throw Object.assign(new Error(message),{isUser:true,status:400})};
 if(!name||name.length>48||/[<>\u0000-\u001f]/.test(name))fail('יש להזין שם מחלקה עד 48 תווים ללא סוגריים זוויתיים');
 const id='cat-'+require('crypto').randomBytes(8).toString('hex');
 const item={id,name,short:name,page:'/category/'+id};
 const ref=col('settings').doc('shopSections');
 return db.runTransaction(async tx=>{
   const doc=await tx.get(ref),data=doc.exists?doc.data():{};
   if(merge(data).some(s=>s.name.toLowerCase()===name.toLowerCase()))fail('כבר קיימת מחלקה בשם הזה');
   tx.set(ref,{items:[...(data.items||[]),item]});
   return item;
 });
}
module.exports={SECTIONS,MAIN,validSection,sectionOf,listSections,addSection};
