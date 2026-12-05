import type { Metadata } from "next";
import { PolicyPage } from "@/components/common/PolicyPage";

export const metadata: Metadata = {
  title: "Returns & Exchanges | STEPX",
  description:
    "Request a free size exchange or return within 7 days of delivery on STEPX men's shoes.",
  alternates: { canonical: "/returns" },
};

export default function ReturnsPage() {
  return (
    <PolicyPage title="Returns & exchanges" updated="4 December 2026">
      <h2>7-day return and exchange window</h2>
      <p>
        You can request a return or a size exchange within 7 days of delivery. Size
        exchanges are free — we pick up the original pair and ship the new size at no
        extra cost, subject to availability.
      </p>

      <h2>How to request</h2>
      <ul>
        <li>Open your account and go to the delivered order.</li>
        <li>
          Choose &quot;Request return / exchange&quot;, pick the reason and submit.
        </li>
        <li>
          Our team reviews the request within 24 working hours and emails you the
          decision with pickup details.
        </li>
      </ul>

      <h2>Condition of the shoes</h2>
      <ul>
        <li>Shoes must be unworn, with original tags, box and packaging.</li>
        <li>Trying the shoes indoors to check the fit is fine.</li>
        <li>
          Shoes that are worn outdoors, damaged or missing the box cannot be
          accepted.
        </li>
      </ul>

      <h2>Refunds</h2>
      <ul>
        <li>
          Once the returned pair passes inspection, the refund is processed within
          5-7 working days.
        </li>
        <li>
          Cash-on-delivery orders are refunded by bank transfer or UPI to the details
          you share with our support team.
        </li>
        <li>Shipping fees are refunded only when the fault is ours.</li>
      </ul>

      <h2>Not eligible</h2>
      <ul>
        <li>Products marked as final sale, unless defective.</li>
        <li>Requests raised after the 7-day window.</li>
        <li>Damage caused by normal wear, water or rough use.</li>
      </ul>

      <h2>Wrong or defective item</h2>
      <p>
        If you received a wrong or defective pair, contact us within 48 hours of
        delivery with photos. We arrange a free pickup and send the correct pair or a
        full refund.
      </p>
    </PolicyPage>
  );
}
