import Link from "next/link";
type Section = { title: string; text: string };
export function InfoPage({ title, intro, sections, contactEmail = "", children }: { title: string; intro: string; sections: Section[]; contactEmail?: string; children?: React.ReactNode }) {
  return <main className="info-page">
    <Link href="/" className="detail-back">← Back to home</Link>
    <h1>{title}</h1><p className="info-intro">{intro}</p>
    {sections.map((section, index) => <section key={index}><h2>{section.title}</h2><p>{section.text}</p></section>)}
    {contactEmail && <p><a className="info-contact-link" href={`mailto:${contactEmail}`}>Email our team</a></p>}
    {children}
  </main>;
}
