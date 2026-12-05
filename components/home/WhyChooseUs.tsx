import { Truck, ShieldCheck, RefreshCcw, Banknote } from "lucide-react";

export default function WhyChooseUs() {
  const features = [
    {
      icon: <Truck size={32} />,
      title: "Free shipping",
      desc: "Free delivery on orders above ₹500",
    },
    {
      icon: <RefreshCcw size={32} />,
      title: "7-day exchange",
      desc: "Wrong size? Exchange it free within 7 days",
    },
    {
      icon: <Banknote size={32} />,
      title: "Cash on delivery",
      desc: "Pay in cash or UPI when the order arrives",
    },
    {
      icon: <ShieldCheck size={32} />,
      title: "Genuine products",
      desc: "Every pair is original STEPX footwear",
    },
  ];

  return (
    <section className="py-20">
      <div className="container-custom">
        <h2 className="text-4xl font-bold text-center mb-12">Why choose STEPX</h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((item) => (
            <div
              key={item.title}
              className="p-8 rounded-2xl border border-gray-200 dark:border-gray-800 text-center"
            >
              <div className="flex justify-center mb-4">{item.icon}</div>

              <h3 className="font-bold text-lg mb-2">{item.title}</h3>

              <p className="text-gray-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
