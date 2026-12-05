import type { Metadata } from "next";
import { PolicyPage } from "@/components/common/PolicyPage";

export const metadata: Metadata = {
  title: "Terms of Service | STEPX",
  description:
    "The terms that apply when you create an account or place an order on STEPX.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of service" updated="4 December 2026">
      <h2>Using the store</h2>
      <p>
        By creating an account or placing an order you agree to these terms. You must
        provide accurate delivery details and be at least 18 years old to order.
      </p>

      <h2>Products and pricing</h2>
      <ul>
        <li>All prices are in Indian Rupees and include applicable taxes.</li>
        <li>
          Product images are for representation; slight colour variation is possible
          between screens.
        </li>
        <li>
          We may correct pricing errors before dispatch and will cancel and refund the
          order if you do not agree to the corrected price.
        </li>
      </ul>

      <h2>Orders and stock</h2>
      <ul>
        <li>
          An order is confirmed only after we verify stock for the size you selected.
        </li>
        <li>
          If a size sells out after you order, we contact you to offer another size or
          a full refund.
        </li>
        <li>We may cancel orders that look fraudulent or abusive.</li>
      </ul>

      <h2>Payments</h2>
      <p>
        Orders are currently cash on delivery. You pay the courier when the parcel
        arrives. No advance payment is collected.
      </p>

      <h2>Return and exchange</h2>
      <p>
        Returns and size exchanges are governed by our{" "}
        <a href="/returns" className="underline font-semibold">
          return policy
        </a>
        . Requests must be raised within 7 days of delivery.
      </p>

      <h2>Account responsibility</h2>
      <p>
        You are responsible for keeping your password safe. Tell us immediately if you
        notice unauthorised activity on your account.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        Our liability for any order is limited to the amount you paid for that order.
        We are not liable for delays caused by couriers, natural events or other
        circumstances outside our control.
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms? Email support@stepx.com.</p>
    </PolicyPage>
  );
}
