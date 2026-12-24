import { InfoPage } from "@/components/info-page";
export const metadata = { title: "Contact us" };
export default function Page() { return <InfoPage title={"Contact us"} intro={"Get in touch with our team for questions about frames and orders."} sections={[{ title: "Email support", text: "For product questions, order updates or general enquiries, email hello@example.com." },{ title: "Support hours", text: "Our sample support hours are Monday to Saturday, 10 am to 6 pm IST." }]} contact />; }
