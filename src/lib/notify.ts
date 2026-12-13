import "server-only";
import nodemailer from "nodemailer";
import { governorateName } from "./governorates";
import type { Message, Order, OrderItem } from "@/db/schema";

/**
 * Optional order notifications. Each channel turns on when its settings exist:
 *  - Email (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, ORDER_NOTIFY_EMAIL)
 *  - Telegram (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID), a free way to get an instant phone alert
 * Failures are logged and never block the order.
 */

const egp = (n: number) => `EGP ${new Intl.NumberFormat("en-EG").format(n)}`;

function transport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 465),
    secure: Number(SMTP_PORT || 465) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

function summary(order: Order, items: OrderItem[]) {
  const lines = items.map((i) => `• ${i.name} ${i.sizeMl}ml × ${i.quantity} — ${egp(i.unitPrice * i.quantity)}`);
  return [
    `New order ${order.code}`,
    `${order.customerName} · ${order.phone}`,
    `${order.address}, ${order.city}, ${governorateName(order.governorate, "en")}`,
    "",
    ...lines,
    order.discount ? `Discount (${order.couponCode}): −${egp(order.discount)}` : "",
    `Shipping: ${order.shipping ? egp(order.shipping) : "Free"}`,
    `Collect on delivery: ${egp(order.total)}`,
    order.notes ? `Note: ${order.notes}` : "",
  ]
    .filter((l) => l !== "")
    .join("\n");
}

export async function notifyNewOrder(order: Order, items: OrderItem[]) {
  const text = summary(order, items);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const jobs: Promise<unknown>[] = [];

  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    jobs.push(
      fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: `${text}\n\n${site}/admin/orders/${order.id}` }),
      }),
    );
  }

  const mail = transport();
  const from = process.env.MAIL_FROM ?? process.env.SMTP_USER;
  if (mail && process.env.ORDER_NOTIFY_EMAIL) {
    jobs.push(
      mail.sendMail({
        from,
        to: process.env.ORDER_NOTIFY_EMAIL,
        subject: `New order ${order.code} · ${egp(order.total)}`,
        text: `${text}\n\n${site}/admin/orders/${order.id}`,
      }),
    );
  }
  if (mail && order.email) {
    const ar = order.locale === "ar";
    jobs.push(
      mail.sendMail({
        from,
        to: order.email,
        subject: ar ? `تم استلام طلبك ${order.code} · لوميرا` : `Your Lumira order ${order.code}`,
        text: ar
          ? `مرحباً ${order.customerName}،\n\nشكراً لطلبك من لوميرا. سنتصل بك للتأكيد قريباً.\nالمبلغ المطلوب عند الاستلام: ${order.total} جنيه\n\nتتبع طلبك: ${site}/ar/order/${order.code}`
          : `Hi ${order.customerName},\n\nThank you for ordering from Lumira. We'll call you shortly to confirm.\nTo pay on delivery: ${egp(order.total)}\n\nTrack your order: ${site}/en/order/${order.code}`,
      }),
    );
  }

  const results = await Promise.allSettled(jobs);
  for (const r of results) if (r.status === "rejected") console.error("Order notification failed:", r.reason);
}

export async function notifyMessage(m: Message) {
  const text = `New message (${m.topic}) from ${m.name}\n${[m.phone, m.email].filter(Boolean).join(" · ")}\n\n${m.body}`;
  const jobs: Promise<unknown>[] = [];
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    jobs.push(
      fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text }),
      }),
    );
  }
  const mail = transport();
  if (mail && process.env.ORDER_NOTIFY_EMAIL) {
    jobs.push(
      mail.sendMail({
        from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
        to: process.env.ORDER_NOTIFY_EMAIL,
        replyTo: m.email || undefined,
        subject: `Lumira contact: ${m.name}`,
        text,
      }),
    );
  }
  const results = await Promise.allSettled(jobs);
  for (const r of results) if (r.status === "rejected") console.error("Message notification failed:", r.reason);
}
