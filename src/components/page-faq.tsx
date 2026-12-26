import { JsonLd, type FaqItem, type Seo } from "@/lib/seo";
export function PageFaq({seo,defaults}:{seo?:Seo;defaults:FaqItem[]}) {
  const items=seo?.faqs?.length?seo.faqs:defaults;
  if(!items.length)return null;
  const schema={"@context":"https://schema.org","@type":"FAQPage",mainEntity:items.map(item=>({"@type":"Question",name:item.question,acceptedAnswer:{"@type":"Answer",text:item.answer}}))};
  return <section className="page-faq" aria-label="Frequently asked questions">
    <JsonLd data={schema}/><h2>Frequently asked questions</h2>
    {items.map((item,index)=><details key={index}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
  </section>;
}
