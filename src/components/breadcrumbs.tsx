import Link from "next/link";
import { breadcrumb, JsonLd } from "@/lib/seo";
export function Breadcrumbs({origin,items}:{origin:string;items:{name:string;path:string}[]}) {
  return <><JsonLd data={breadcrumb(origin,items)}/>
    <nav aria-label="Breadcrumb" className="frame-breadcrumb"><ol>{items.map((item,index)=><li key={item.path} aria-current={index===items.length-1?"page":undefined}>
      {index===items.length-1?item.name:<Link href={item.path}>{item.name}</Link>}
    </li>)}</ol></nav></>;
}
