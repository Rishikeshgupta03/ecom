import Link from "next/link";
import { ReactNode } from "react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";

interface PolicyPageProps {
  title: string;
  updated: string;
  children: ReactNode;
}

export function PolicyPage({ title, updated, children }: PolicyPageProps) {
  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="container-custom max-w-3xl">
          <nav className="mb-4 flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-black dark:hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-black dark:text-white">{title}</span>
          </nav>

          <h1 className="text-heading-lg mb-2">{title}</h1>
          <p className="text-sm text-gray-500 mb-10">Last updated: {updated}</p>

          <div className="space-y-6 text-gray-700 dark:text-gray-300 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-black [&_h2]:dark:text-white [&_h2]:mt-8 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_p]:leading-relaxed">
            {children}
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
