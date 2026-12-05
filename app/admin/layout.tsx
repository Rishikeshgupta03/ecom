"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Store } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";

const adminLinks = [
  { label: "Overview", href: "/admin" },
  { label: "Products", href: "/admin/products" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Customers", href: "/admin/customers" },
  { label: "Analytics", href: "/admin/analytics" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, token, logout } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <main className="min-h-screen bg-white dark:bg-black">
        <div className="container-custom py-20 text-gray-500">
          Loading admin panel...
        </div>
      </main>
    );
  }

  if (!user || !token) {
    return (
      <main className="min-h-screen bg-white dark:bg-black">
        <div className="container-custom py-24 text-center">
          <p className="mb-6">Please log in with an admin account</p>
          <Link href="/login" className="btn-primary">
            Go to login
          </Link>
        </div>
      </main>
    );
  }

  if (user.role !== "admin") {
    return (
      <main className="min-h-screen bg-white dark:bg-black">
        <div className="container-custom py-24 text-center">
          <p className="text-xl font-semibold mb-2">Admin access required</p>
          <p className="text-gray-500 mb-6">
            This account does not have permission to view the admin panel.
          </p>
          <Link href="/dashboard" className="btn-primary">
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <header className="border-b border-gray-200 dark:border-gray-800 sticky top-0 z-40 bg-white/95 dark:bg-black/95 backdrop-blur">
        <div className="container-custom flex h-16 items-center justify-between gap-4">
          <Link href="/admin" className="font-black tracking-tight">
            STEPX <span className="text-xs text-gray-500 font-semibold">ADMIN</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-gray-500">{user.email}</span>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-900"
            >
              <Store size={15} /> View store
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <LogOut size={15} /> Log out
            </button>
          </div>
        </div>
      </header>

      <div className="container-custom py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-56 shrink-0">
            <nav className="flex flex-row lg:flex-col gap-1 overflow-x-auto pb-1 lg:sticky lg:top-24">
              {adminLinks.map((link) => {
                const isActive =
                  link.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition ${
                      isActive
                        ? "bg-black text-white dark:bg-white dark:text-black"
                        : "hover:bg-gray-100 dark:hover:bg-gray-900"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <div className="flex-1 min-w-0">{children}</div>
        </div>
      </div>
    </main>
  );
}
