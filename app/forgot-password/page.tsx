"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import axios from "axios";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [devLink, setDevLink] = useState("");
  const [error, setError] = useState("");

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    setDevLink("");

    try {
      const response = await axios.post("/api/auth/forgot-password", { email });
      setMessage(response.data.message);
      if (response.data.devLink) setDevLink(response.data.devLink);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Could not send the reset link."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="max-w-md mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-heading-lg mb-2">Forgot password?</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Enter your email and we&apos;ll send you a reset link
            </p>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onSubmit={onSubmit}
            className="space-y-6"
          >
            {error && (
              <div className="bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300 p-4 rounded-lg text-sm">
                {error}
              </div>
            )}

            {message && (
              <div className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 p-4 rounded-lg text-sm">
                {message}
                {devLink && (
                  <p className="mt-2">
                    Development mode (no SMTP configured):{" "}
                    <Link href={devLink} className="underline font-semibold">
                      open reset link
                    </Link>
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold mb-2">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Sending..." : "Send reset link"}
            </button>
          </motion.form>

          <div className="text-center mt-8 text-sm text-gray-600 dark:text-gray-400">
            <Link href="/login" className="font-semibold hover:underline">
              ← Back to sign in
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
