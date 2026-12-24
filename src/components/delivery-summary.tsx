"use client";

import { useEffect, useState } from "react";

type Delivery = { name: string; phone: string; address: string; pincode: string; state: string; email?: string };

export function DeliverySummary() {
  const [details, setDetails] = useState<Delivery | null>(null);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("frame-order-details");
      if (saved) setDetails(JSON.parse(saved) as Delivery);
    } catch { /* No saved delivery details available. */ }
  }, []);
  if (!details) return null;
  return <section className="delivery-summary"><h2>Delivery details</h2><p>{details.name}</p><p>{details.phone}</p><p>{details.address}, {details.state} {details.pincode}</p>{details.email && <p>{details.email}</p>}</section>;
}
