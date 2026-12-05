"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import axios from "axios";

export function Footer() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const response = await axios.post("/api/newsletter", { email });
      setMessage(
        response.data.message || "You are subscribed. Watch your inbox for offers."
      );
      setEmail("");
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not subscribe right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="bg-black text-white dark:bg-gray-950">
      <div className="container-custom py-12">
        {/* Newsletter */}
        <div className="mb-12 pb-12 border-b border-gray-800">
          <h3 className="text-2xl font-bold mb-3">Get new drops and offers</h3>
          <p className="text-gray-400 mb-5 text-sm">
            Join the STEPX list for early access to new shoes and member-only
            discounts.
          </p>

          <form onSubmit={subscribe} className="flex flex-col sm:flex-row gap-2 max-w-xl">
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              className="flex-1 px-4 py-3 rounded-lg bg-gray-900 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-3 bg-white text-black font-semibold rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-60"
            >
              {busy ? "Joining..." : "Subscribe"}
            </button>
          </form>

          {message && <p className="text-sm text-green-400 mt-3">{message}</p>}
          {error && <p className="text-sm text-red-400 mt-3">{error}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div>
            <h4 className="text-lg font-bold mb-4">STEPX</h4>
            <p className="text-gray-400 text-sm">
              Premium men&apos;s footwear designed for everyday comfort. Casual,
              formal and outdoor shoes, built to last.
            </p>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-4">Shop</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link href="/products" className="hover:text-white transition-colors">
                  All shoes
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=casual"
                  className="hover:text-white transition-colors"
                >
                  Casual
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=formal"
                  className="hover:text-white transition-colors"
                >
                  Formal
                </Link>
              </li>
              <li>
                <Link href="/size-guide" className="hover:text-white transition-colors">
                  Size guide
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-4">Help</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link href="/shipping" className="hover:text-white transition-colors">
                  Shipping &amp; delivery
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-white transition-colors">
                  Returns &amp; exchanges
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact us
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About STEPX
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-4">Support</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex items-center gap-2">
                <Mail size={16} />
                <a href="mailto:support@stepx.com" className="hover:text-white">
                  support@stepx.com
                </a>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  Terms of service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()} STEPX. All rights reserved.
          </p>
          <p className="text-xs text-gray-500">
            Cash on delivery available across India.
          </p>
        </div>
      </div>
    </footer>
  );
}
