export interface InvoiceItem {
  name: string;
  size?: string;
  color?: string;
  quantity: number;
  price: number;
}

export interface InvoiceData {
  _id: string;
  invoiceNumber?: string;
  createdAt: string;
  orderStatus: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCost: number;
  tax: number;
  totalAmount: number;
  orderNotes?: string;
  items: InvoiceItem[];
  shippingAddress?: {
    name?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
}

export interface InvoiceCustomer {
  name?: string;
  email?: string;
}

function money(value: number): string {
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value || 0)}`;
}

/**
 * Builds the invoice in the browser with jsPDF and triggers a download.
 * Imported dynamically from the order page so the PDF library is only loaded
 * when the customer actually asks for an invoice.
 */
export async function downloadInvoice(
  order: InvoiceData,
  customer: InvoiceCustomer = {}
): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const valueX = pageWidth - margin;

  let y = 22;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(17, 17, 17);
  doc.text("STEPX", margin, y);

  doc.setFontSize(14);
  doc.text("INVOICE", valueX, y, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text("Premium men's footwear", margin, y + 6);
  doc.text("support@stepx.com", valueX, y + 6, { align: "right" });

  if (process.env.NEXT_PUBLIC_GSTIN) {
    doc.text(`GSTIN: ${process.env.NEXT_PUBLIC_GSTIN}`, valueX, y + 11, {
      align: "right",
    });
  }

  doc.setDrawColor(225, 225, 225);
  doc.line(margin, y + 10, valueX, y + 10);
  y += 20;

  // Order meta
  const invoiceNo =
    order.invoiceNumber || `SX-${order._id.slice(-8).toUpperCase()}`;
  const orderDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text(`Invoice no: ${invoiceNo}`, margin, y);
  doc.text(`Order date: ${orderDate}`, margin, y + 5);
  doc.text(`Payment: ${order.paymentMethod || "COD"}`, margin, y + 10);
  doc.text(
    `Status: ${(order.orderStatus || "").toUpperCase()}`,
    valueX,
    y,
    { align: "right" }
  );

  // Billed to
  const address = order.shippingAddress;
  const billedName = address?.name || customer.name || "Customer";

  y += 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(17, 17, 17);
  doc.text("BILL TO", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(70, 70, 70);
  doc.text(billedName, margin, y);
  y += 5;

  if (address?.phone) {
    doc.text(address.phone, margin, y);
    y += 5;
  }

  const addressLines = [
    address?.street,
    address?.city,
    [address?.state, address?.pincode].filter(Boolean).join(" - "),
    address?.country,
  ].filter(Boolean) as string[];

  for (const line of addressLines) {
    doc.text(line, margin, y);
    y += 5;
  }

  if (customer.email) {
    doc.text(customer.email, margin, y);
    y += 5;
  }

  // Items table header
  y += 6;
  doc.setFillColor(245, 245, 245);
  doc.rect(margin, y - 6, contentWidth, 9, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(40, 40, 40);
  doc.text("ITEM", margin + 3, y);
  doc.text("QTY", margin + contentWidth - 52, y, { align: "right" });
  doc.text("RATE", margin + contentWidth - 24, y, { align: "right" });
  doc.text("AMOUNT", valueX - 3, y, { align: "right" });

  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(50, 50, 50);

  for (const item of order.items) {
    const variant = [item.size ? `Size ${item.size}` : "", item.color]
      .filter(Boolean)
      .join(" / ");
    const label = variant ? `${item.name} (${variant})` : item.name;
    const nameLines = doc.splitTextToSize(label, contentWidth - 78) as string[];
    const rowHeight = Math.max(8, nameLines.length * 5);

    if (y + rowHeight > pageHeight - 45) {
      doc.addPage();
      y = 22;
    }

    doc.text(nameLines, margin + 3, y);
    doc.text(String(item.quantity), margin + contentWidth - 52, y, {
      align: "right",
    });
    doc.text(money(item.price), margin + contentWidth - 24, y, {
      align: "right",
    });
    doc.text(money(item.price * item.quantity), valueX - 3, y, {
      align: "right",
    });

    y += rowHeight;
  }

  doc.setDrawColor(230, 230, 230);
  doc.line(margin, y, valueX, y);
  y += 10;

  if (y > pageHeight - 70) {
    doc.addPage();
    y = 22;
  }

  // Totals
  const labelX = valueX - 55;

  const row = (label: string, value: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(bold ? 11 : 10);
    doc.setTextColor(bold ? 17 : 70, bold ? 17 : 70, bold ? 17 : 70);
    doc.text(label, labelX, y);
    doc.text(value, valueX, y, { align: "right" });
    y += bold ? 7 : 6;
  };

  row("Subtotal", money(order.subtotal));

  if (order.discount > 0) {
    row(
      `Discount${order.couponCode ? ` (${order.couponCode})` : ""}`,
      `-${money(order.discount)}`
    );
  }

  row(
    "Shipping",
    order.shippingCost === 0 ? "FREE" : money(order.shippingCost)
  );
  row("Tax", money(order.tax));

  doc.setDrawColor(220, 220, 220);
  doc.line(labelX, y - 3, valueX, y - 3);
  y += 4;

  row("Total", money(order.totalAmount), true);

  if (order.orderNotes) {
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    const notes = doc.splitTextToSize(
      `Order notes: ${order.orderNotes}`,
      contentWidth
    ) as string[];
    doc.text(notes, margin, y);
  }

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(130, 130, 130);
  doc.text("Thank you for shopping with STEPX.", margin, pageHeight - 20);
  doc.text(
    "This is a computer generated invoice and does not require a signature.",
    margin,
    pageHeight - 15
  );

  doc.save(`STEPX-invoice-${order._id.slice(-8).toUpperCase()}.pdf`);
}
