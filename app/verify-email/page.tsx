"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";

function VerifyEmailStatus() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [state, setState] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token ? "Verifying your email..." : "This verification link is missing its token."
  );
  const requested = useRef(false);

  useEffect(() => {
    if (!token || requested.current) return;
    requested.current = true;

    const verify = async () => {
      try {
        const response = await axios.post("/api/auth/verify-email", { token });
        setState("success");
        setMessage(response.data.message || "Email verified.");
      } catch (err: any) {
        setState("error");
        setMessage(
          err.response?.data?.message || "Could not verify this email address."
        );
      }
    };

    verify();
  }, [token]);

  return (
    <div className="text-center">
      <div
        className={`mb-8 p-6 rounded-2xl text-sm ${
          state === "success"
            ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
            : state === "error"
            ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
            : "bg-gray-100 dark:bg-gray-900 text-gray-600 dark:text-gray-400"
        }`}
      >
        {message}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link href="/dashboard" className="btn-primary inline-block">
          Go to dashboard
        </Link>
        <Link
          href="/login"
          className="px-6 py-3 rounded-lg border border-gray-300 dark:border-gray-700 font-semibold"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="max-w-md mx-auto px-4">
          <h1 className="text-heading-lg mb-10 text-center">Email verification</h1>

          <Suspense fallback={<p className="text-gray-500 text-center">Loading...</p>}>
            <VerifyEmailStatus />
          </Suspense>
        </div>
      </div>

      <Footer />
    </main>
  );
}
