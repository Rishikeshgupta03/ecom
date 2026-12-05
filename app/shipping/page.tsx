import type { Metadata } from "next";
import { PolicyPage } from "@/components/common/PolicyPage";

export const metadata: Metadata = {
  title: "Shipping & Delivery | STEPX",
  description:
    "Delivery timelines, shipping charges and cash-on-delivery details for STEPX men's shoes.",
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  return (
    <PolicyPage title="Shipping & delivery" updated="4 December 2026">
      <h2>Delivery timelines</h2>
      <ul>
        <li>Orders are packed within 24 working hours of confirmation.</li>
        <li>Metro cities: 3-5 working days after dispatch.</li>
        <li>Other cities and towns: 4-6 working days after dispatch.</li>
        <li>North-East and remote pincodes: 5-7 working days after dispatch.</li>
      </ul>

      <h2>Shipping charges</h2>
      <ul>
        <li>Free shipping on all orders above ₹500.</li>
        <li>A flat ₹50 shipping fee applies to orders up to ₹500.</li>
        <li>No extra charge for size exchanges within the return window.</li>
      </ul>

      <h2>Cash on delivery</h2>
      <p>
        Cash on delivery is available on all serviceable pincodes. You can pay in
        cash or by UPI to the delivery partner when the order arrives. No advance
        payment is required.
      </p>

      <h2>Tracking your order</h2>
      <p>
        Once your order is dispatched we email the courier name and AWB number, and
        the same details appear on the order page in your account. You can also see
        every status change — pending, confirmed, shipped and delivered — on that
        page.
      </p>

      <h2>Address changes</h2>
      <p>
        Need to change the delivery address? Contact us before the order is marked
        as shipped. Once a parcel is with the courier, the address cannot be
        changed.
      </p>

      <h2>Undelivered parcels</h2>
      <p>
        If a delivery attempt fails, the courier will try again. Parcels that remain
        undelivered after three attempts are returned to us and the order is
        cancelled. For prepaid orders a refund is issued to the original payment
        method.
      </p>
    </PolicyPage>
  );
}
