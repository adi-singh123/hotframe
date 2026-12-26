const benefits = [
  {icon:"frame",title:"Carframe designs",text:"Explore framed miniature cars for your space."},
  {icon:"tag",title:"Clear pricing",text:"See the listed price on every frame."},
  {icon:"sliders",title:"Shop by budget",text:"Find frames in your preferred price range."},
  {icon:"bag",title:"Simple ordering",text:"Add your favorites to the bag to order."},
] as const;

function BenefitIcon({name}:{name:typeof benefits[number]["icon"]}) {
  const paths={
    frame:<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M6 15h12M7 14l2-4h6l3 4M9 16h.01M16 16h.01"/></>,
    tag:<><path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1.3"/></>,
    sliders:<><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></>,
    bag:<><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
export function HomeBenefits() {
  return <section className="home-benefits" aria-label="Shopping at Hotframe">
    <ul>{benefits.map(item=><li key={item.icon}><span className="benefit-icon"><BenefitIcon name={item.icon}/></span>
      <div><h2>{item.title}</h2><p>{item.text}</p></div></li>)}</ul>
  </section>;
}
