import type { Metadata } from "next";
import { PolicyPage } from "@/components/common/PolicyPage";

export const metadata: Metadata = {
  title: "Privacy Policy | STEPX",
  description:
    "How STEPX collects, uses and protects your personal data when you shop for men's shoes.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy policy" updated="4 December 2026">
      <h2>What we collect</h2>
      <ul>
        <li>Account details: name, email address and encrypted password.</li>
        <li>
          Order details: delivery address, phone number, items ordered, sizes and
          colours.
        </li>
        <li>Technical data: browser type, device and pages visited.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To create and manage your account.</li>
        <li>To pack, ship and deliver your orders and handle returns.</li>
        <li>To send order updates, verification and password reset emails.</li>
        <li>To prevent fraud and keep the store secure.</li>
      </ul>

      <h2>What we never do</h2>
      <ul>
        <li>We never sell your personal data.</li>
        <li>We never store card numbers on our servers.</li>
        <li>Passwords are stored as one-way bcrypt hashes, never as plain text.</li>
      </ul>

      <h2>Who we share data with</h2>
      <p>
        Only the people who need it to complete your order: our courier partners
        (name, address, phone) and our email provider for transactional emails. We
        may disclose data when required by law.
      </p>

      <h2>Cookies and storage</h2>
      <p>
        We use browser storage to keep your cart and login session. You can clear it
        from your browser settings at any time; clearing it signs you out and empties
        the cart.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>You can update your name and addresses from your account.</li>
        <li>
          You can ask us to delete your account and personal data by writing to
          support@stepx.com.
        </li>
        <li>You can unsubscribe from marketing emails at any time.</li>
      </ul>

      <h2>Contact</h2>
      <p>
        Questions about this policy? Email support@stepx.com and we will respond
        within 2 working days.
      </p>
    </PolicyPage>
  );
}
