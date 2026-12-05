import { getAppUrl, renderEmail, sendMail, escapeHtml } from "./mailer";

export interface EmailOrderItem {
  name: string;
  size?: string;
  color?: string;
  quantity: number;
  price: number;
}

export interface EmailOrder {
  _id: string;
  invoiceNumber?: string;
  createdAt?: string | Date;
  orderStatus: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCost: number;
  tax: number;
  totalAmount: number;
  products: EmailOrderItem[];
  shippingAddress?: {
    name?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  tracking?: { courier?: string; number?: string };
}

export interface EmailCustomer {
  name?: string;
  email?: string;
}

function money(value: number): string {
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)}`;
}

function orderNumber(order: EmailOrder): string {
  return order.invoiceNumber || `SX-${order._id.slice(-8).toUpperCase()}`;
}

function itemsRows(order: EmailOrder): string {
  return order.products
    .map((item) => {
      const variant = [item.size ? `Size ${item.size}` : "", item.color]
        .filter(Boolean)
        .join(" / ");

      return `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0f0f0">
          ${escapeHtml(item.name)}${variant ? ` <span style="color:#777">(${escapeHtml(variant)})</span>` : ""}
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;text-align:center">${item.quantity}</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;text-align:right">${money(
          item.price * item.quantity
        )}</td>
      </tr>`;
    })
    .join("");
}

function trackingUrl(courier?: string, number?: string): string | null {
  if (!number) return null;

  const name = (courier || "").toLowerCase();
  const encoded = encodeURIComponent(number);

  if (name.includes("delhivery")) return `https://www.delhivery.com/track/package/${encoded}`;
  if (name.includes("bluedart") || name.includes("blue dart"))
    return `https://www.bluedart.com/tracking?trackNumber=${encoded}`;
  if (name.includes("dtdc")) return `https://www.dtdc.in/tracking/tracking_results.asp?strCnno=${encoded}`;
  if (name.includes("ekart")) return `https://ekartlogistics.com/track/${encoded}`;
  if (name.includes("xpressbees"))
    return `https://www.xpressbees.com/shipment/tracking?awbNo=${encoded}`;
  if (name.includes("india post") || name.includes("speed post"))
    return `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx`;

  return null;
}

function addressBlock(order: EmailOrder): string {
  const address = order.shippingAddress;
  if (!address) return "";

  const lines = [
    address.name,
    address.phone,
    address.street,
    [address.city, address.state].filter(Boolean).join(", "),
    [address.pincode, address.country].filter(Boolean).join(" "),
  ].filter(Boolean);

  return `<p style="margin:20px 0 0;color:#555;font-size:14px;line-height:1.6">
    <strong>Delivery address</strong><br />${lines
      .map((line) => escapeHtml(String(line)))
      .join("<br />")}
  </p>`;
}

function totalsBlock(order: EmailOrder): string {
  return `<table style="width:100%;margin-top:16px;font-size:14px;border-collapse:collapse">
    <tr><td style="padding:4px 0">Subtotal</td><td style="text-align:right">${money(
      order.subtotal
    )}</td></tr>
    ${
      order.discount > 0
        ? `<tr><td style="padding:4px 0;color:#0a7">Discount${
            order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""
          }</td><td style="text-align:right;color:#0a7">-${money(
            order.discount
          )}</td></tr>`
        : ""
    }
    <tr><td style="padding:4px 0">Shipping</td><td style="text-align:right">${
      order.shippingCost === 0 ? "FREE" : money(order.shippingCost)
    }</td></tr>
    <tr><td style="padding:4px 0">Tax</td><td style="text-align:right">${money(
      order.tax
    )}</td></tr>
    <tr><td style="padding:10px 0 0;font-weight:700;border-top:1px solid #eee">Total</td>
        <td style="padding:10px 0 0;text-align:right;font-weight:700;border-top:1px solid #eee">${money(
          order.totalAmount
        )}</td></tr>
  </table>`;
}

async function send(
  customer: EmailCustomer | undefined,
  subject: string,
  heading: string,
  body: string,
  footer?: string
): Promise<void> {
  if (!customer?.email) return;

  try {
    await sendMail({
      to: customer.email,
      subject,
      html: renderEmail({ heading, body, footer }),
      text: `${heading}\n\n${body.replace(/<[^>]+>/g, " ")}`,
    });
  } catch (error) {
    console.error("[email] Order email failed:", error);
  }
}

export async function sendOrderConfirmationEmail(
  order: EmailOrder,
  customer: EmailCustomer
): Promise<void> {
  const link = `${getAppUrl()}/dashboard/orders/${order._id}`;

  const body = `
    <p>Hi ${escapeHtml(customer.name || "there")},</p>
    <p>Thank you for your order <strong>#${escapeHtml(
      orderNumber(order)
    )}</strong>. We have received it and will confirm it shortly.</p>
    <table style="width:100%;font-size:14px;border-collapse:collapse;margin-top:12px">
      <tr style="color:#777;font-size:12px;text-transform:uppercase">
        <td style="padding-bottom:6px">Item</td>
        <td style="padding-bottom:6px;text-align:center">Qty</td>
        <td style="padding-bottom:6px;text-align:right">Amount</td>
      </tr>
      ${itemsRows(order)}
    </table>
    ${totalsBlock(order)}
    ${addressBlock(order)}
    <p style="margin-top:20px;font-size:14px;color:#555">Payment method: <strong>${
      order.paymentMethod === "COD" ? "Cash on delivery" : escapeHtml(order.paymentMethod)
    }</strong></p>
    <p style="margin-top:16px"><a href="${link}" style="color:#111">View your order</a></p>`;

  await send(
    customer,
    `Order confirmed - #${orderNumber(order)}`,
    "Order received",
    body
  );
}

const STATUS_TEXT: Record<string, { heading: string; line: string }> = {
  confirmed: {
    heading: "Your order is confirmed",
    line: "We have confirmed your order and started preparing it for dispatch.",
  },
  shipped: {
    heading: "Your order has shipped",
    line: "Your shoes are on the way. You can track the shipment with the details below.",
  },
  delivered: {
    heading: "Your order was delivered",
    line: "Your order has been delivered. We hope the fit is right! You can request an exchange within 7 days from your account.",
  },
  cancelled: {
    heading: "Your order was cancelled",
    line: "Your order has been cancelled. If you did not ask for this, please contact support.",
  },
  pending: {
    heading: "Your order is pending",
    line: "We have received your order and it is waiting for confirmation.",
  },
};

export async function sendOrderStatusEmail(
  order: EmailOrder,
  customer: EmailCustomer,
  status: string
): Promise<void> {
  const copy = STATUS_TEXT[status] || {
    heading: `Order update: ${status}`,
    line: `Your order status is now ${status}.`,
  };

  const link = `${getAppUrl()}/dashboard/orders/${order._id}`;
  const url = trackingUrl(order.tracking?.courier, order.tracking?.number);

  const trackingBlock = order.tracking?.number
    ? `<p style="margin-top:16px;font-size:14px">
        Courier: <strong>${escapeHtml(order.tracking.courier || "Courier")}</strong><br />
        AWB / Tracking number: <strong>${escapeHtml(order.tracking.number)}</strong>
        ${url ? `<br /><a href="${url}" style="color:#111">Track shipment</a>` : ""}
      </p>`
    : "";

  const body = `
    <p>Hi ${escapeHtml(customer.name || "there")},</p>
    <p>${copy.line}</p>
    <p style="font-size:14px;color:#555">Order <strong>#${escapeHtml(
      orderNumber(order)
    )}</strong> · ${order.products
      .map((item) => escapeHtml(item.name))
      .join(", ")}</p>
    ${trackingBlock}
    <p style="margin-top:16px"><a href="${link}" style="color:#111">View your order</a></p>`;

  await send(
    customer,
    `${copy.heading} - #${orderNumber(order)}`,
    copy.heading,
    body
  );
}

export async function sendReturnUpdateEmail(
  order: EmailOrder,
  customer: EmailCustomer,
  decision: "approved" | "rejected" | "completed",
  note?: string
): Promise<void> {
  const copy =
    decision === "approved"
      ? "Your return/exchange request has been approved. Our team will contact you with the pickup details."
      : decision === "rejected"
      ? "We could not approve your return/exchange request for this order."
      : "Your return/exchange has been completed. Any refund due will be processed within 5-7 working days.";

  const body = `
    <p>Hi ${escapeHtml(customer.name || "there")},</p>
    <p>${copy}</p>
    <p style="font-size:14px;color:#555">Order <strong>#${escapeHtml(
      orderNumber(order)
    )}</strong></p>
    ${
      note
        ? `<p style="font-size:14px;color:#555">Note from our team: ${escapeHtml(
            note
          )}</p>`
        : ""
    }
    <p style="margin-top:16px"><a href="${getAppUrl()}/dashboard/orders/${order._id}" style="color:#111">View your order</a></p>`;

  await send(
    customer,
    `Return request ${decision} - #${orderNumber(order)}`,
    `Return request ${decision}`,
    body
  );
}

export { orderNumber, money as formatEmailMoney, trackingUrl };
