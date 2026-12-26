function text(value,max){
 if(value===undefined||value===null||value==='')return '';
 if(typeof value!=='string'||value.length>max||/[<>\x00-\x1f]/.test(value))throw new Error('Invalid SEO text.');
 return value.trim();
}
function cleanSeo(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid SEO settings.');
 const image=text(value.image,300);
 if(image&&!/^\/media\/[a-zA-Z0-9-]+\.(png|jpg|webp)$/.test(image)&&!/^\/uploads\/[a-zA-Z0-9-]+\.(png|jpg|webp)$/.test(image))throw new Error('Use an uploaded SEO image.');
 const faqs=value.faqs||[];if(!Array.isArray(faqs)||faqs.length>12)throw new Error('Use up to 12 FAQs.');
 const cleanFaqs=faqs.map(f=>{
  if(!f)throw new Error('Complete every FAQ question and answer.');
  const question=text(f.question,200);
  const answer=text(typeof f.answer==='string'?f.answer.replace(/\s+/g,' '):f.answer,1200);
  if(!question||!answer)throw new Error('Complete every FAQ question and answer.');
  return {question,answer};
 });
 return {faqs:cleanFaqs,title:text(value.title,160),description:text(value.description,320),h1:text(value.h1,160),image,schemaName:text(value.schemaName,160),schemaDescription:text(value.schemaDescription,500),noIndex:value.noIndex===true};
}
function cleanSiteSeo(value={}){
 const raw=text(value.siteUrl,300);
 let siteUrl='';
 if(raw){let url;try{url=new URL(raw);}catch{throw new Error('Enter a valid HTTPS site URL.');}
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw new Error('Enter an HTTPS site origin without a path.');
 siteUrl=url.origin;}
 return {siteUrl,home:cleanSeo(value.home),frames:cleanSeo(value.frames),stories:cleanSeo(value.stories)};
}
module.exports={cleanSeo,cleanSiteSeo};
