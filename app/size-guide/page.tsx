import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";

export const metadata: Metadata = {
  title: "Men's Shoe Size Guide | STEPX",
  description:
    "Convert UK, EU and US men's shoe sizes and measure your foot at home to get the right STEPX fit the first time.",
  alternates: { canonical: "/size-guide" },
};

const rows = [
  { uk: "6", eu: "39-40", us: "7", cm: "24.5" },
  { uk: "7", eu: "40-41", us: "8", cm: "25.4" },
  { uk: "8", eu: "42", us: "9", cm: "26.2" },
  { uk: "9", eu: "43", us: "10", cm: "27.1" },
  { uk: "10", eu: "44-45", us: "11", cm: "28.0" },
  { uk: "11", eu: "46", us: "12", cm: "28.8" },
];

export default function SizeGuidePage() {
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
            <span className="text-black dark:text-white">Size guide</span>
          </nav>

          <h1 className="text-heading-lg mb-3">Men&apos;s shoe size guide</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-10">
            STEPX shoes use UK sizing. Find your size below, or measure your foot in
            under a minute.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800 mb-12">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900 text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">UK</th>
                  <th className="px-4 py-3 font-semibold">EU</th>
                  <th className="px-4 py-3 font-semibold">US</th>
                  <th className="px-4 py-3 font-semibold">Foot length (cm)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.uk}
                    className="border-t border-gray-100 dark:border-gray-800"
                  >
                    <td className="px-4 py-3 font-semibold">{row.uk}</td>
                    <td className="px-4 py-3">{row.eu}</td>
                    <td className="px-4 py-3">{row.us}</td>
                    <td className="px-4 py-3">{row.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="text-xl font-bold mb-4">How to measure your foot</h2>
          <ol className="list-decimal pl-5 space-y-2 text-gray-700 dark:text-gray-300 mb-10">
            <li>Stand on a sheet of paper with your heel against a wall.</li>
            <li>Mark the tip of your longest toe and measure heel to toe in cm.</li>
            <li>
              Measure both feet in the evening (feet swell during the day) and use
              the longer measurement.
            </li>
            <li>
              Add 0.5 cm of breathing room, then match the total to the table above.
            </li>
          </ol>

          <h2 className="text-xl font-bold mb-4">Fit notes</h2>
          <ul className="list-disc pl-5 space-y-2 text-gray-700 dark:text-gray-300">
            <li>Between two sizes? Choose the larger size for sneakers.</li>
            <li>Formal leather shoes stretch slightly; choose your exact size.</li>
            <li>
              Still unsure? Order one size and request a free size exchange within 7
              days of delivery.
            </li>
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary">
              Shop men&apos;s shoes
            </Link>
            <Link href="/returns" className="btn-secondary">
              Return &amp; exchange policy
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
