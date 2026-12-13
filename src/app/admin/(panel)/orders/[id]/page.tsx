import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder } from "@/lib/admin-data";
import { getAdmin, requireAdmin } from "@/lib/auth";
import { Card, PageHeader, StatusBadge, egp } from "@/components/admin/ui";
import { NEXT_STATUSES, STATUS_ACTION, STATUS_LABEL } from "@/lib/order-flow";
import { addOrderNote, setOrderStatus } from "@/app/admin/actions";
import { formatDate } from "@/lib/format";
import { governorateName } from "@/lib/governorates";
import type { OrderStatus } from "@/db/schema";
import { PrintButton } from "@/components/admin/PrintButton";
import { ConfirmButton } from "@/components/admin/ConfirmButton";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[id]">) {
  if (!(await getAdmin())) return { title: "Order" };
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return { title: "Order" };
  const data = await getOrder(numId);
  return { title: data ? data.order.code : "Order" };
}

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();
  const data = await getOrder(numId);
  if (!data) notFound();
  const { order, items, events, previousOrders } = data;
  const next = NEXT_STATUSES[order.status];
  const intl = order.phone.replace(/^0/, "20");
  const waText = encodeURIComponent(
    order.locale === "ar"
      ? `مرحباً ${order.customerName}، معك لوميرا بخصوص طلبك ${order.code} بقيمة ${order.total} جنيه. هل نؤكد التوصيل إلى ${order.city}؟`
      : `Hi ${order.customerName}, this is Lumira about your order ${order.code} (EGP ${order.total}). Can we confirm delivery to ${order.city}?`,
  );

  return (
    <>
      <Link href="/admin/orders" className="mb-6 inline-block text-sm text-muted hover:text-accent print:hidden">
        ← Orders
      </Link>
      <PageHeader
        eyebrow={formatDate(order.createdAt)}
        title={order.code}
        plain
        actions={
          <>
            <StatusBadge status={order.status} />
            <PrintButton />
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-6">
          {next.length > 0 && (
            <Card title="Next step" className="print:hidden">
              <form action={setOrderStatus} className="flex flex-col gap-4 p-5">
                <input type="hidden" name="id" value={order.id} />
                <input name="note" placeholder="Note (optional): courier, tracking number, reason…" className="field" maxLength={500} />
                <div className="flex flex-wrap items-center gap-2">
                  {next.map((st) =>
                    st === "cancelled" || st === "returned" ? (
                      <ConfirmButton
                        key={st}
                        name="status"
                        value={st}
                        message={st === "cancelled" ? "Cancel this order and restore stock?" : "Mark returned and restore stock?"}
                        confirmLabel={st === "cancelled" ? "Yes, cancel" : "Yes, mark returned"}
                        cancelLabel="Back"
                      >
                        {STATUS_ACTION[st]}
                      </ConfirmButton>
                    ) : (
                      <button
                        key={st}
                        name="status"
                        value={st}
                        className="h-10 rounded-full bg-ink px-5 text-sm text-bg transition-colors hover:bg-accent hover:text-on-accent"
                      >
                        {STATUS_ACTION[st]}
                      </button>
                    ),
                  )}
                </div>
                {next.some((s) => s === "cancelled" || s === "returned") && (
                  <p className="text-sm text-muted">Cancelling or marking returned puts the items back in stock.</p>
                )}
              </form>
            </Card>
          )}

          <Card title={`Items · ${items.reduce((a, i) => a + i.quantity, 0)}`}>
            <ul className="divide-y divide-line">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-4 px-5 py-4">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-bg-2">
                    {it.image && <Image src={it.image} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="flex-1">
                    <p>{it.name}</p>
                    <p className="text-sm text-muted">
                      {it.sizeMl} ml · {egp(it.unitPrice)} × {it.quantity}
                    </p>
                  </div>
                  <span className="tabular-nums">{egp(it.unitPrice * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t border-line px-5 py-4 text-[0.97rem]">
              <div className="flex justify-between text-muted">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{egp(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Discount{order.couponCode ? ` · ${order.couponCode}` : ""}</dt>
                  <dd className="tabular-nums">−{egp(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <dt>Shipping · {governorateName(order.governorate, "en")}</dt>
                <dd className="tabular-nums">{order.shipping ? egp(order.shipping) : "Free"}</dd>
              </div>
              <div className="flex justify-between pt-2 text-xl">
                <dt>Collect on delivery</dt>
                <dd className="tabular-nums">{egp(order.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Timeline" className="print:hidden">
            <ol className="relative flex flex-col gap-5 p-5 ps-9">
              <span className="absolute top-6 bottom-6 left-[1.4rem] w-px bg-line" />
              {events.map((e) => (
                <li key={e.id} className="relative">
                  <span className={`absolute top-1.5 -left-[1.05rem] size-2.5 rounded-full ring-4 ring-bg ${e.status === "note" ? "bg-muted" : "bg-accent"}`} />
                  <p>
                    {e.status === "note" ? "Note" : STATUS_LABEL[e.status as OrderStatus] ?? e.status}
                    <span className="ms-2 text-sm text-muted">{formatDate(e.createdAt)}</span>
                  </p>
                  {e.note && <p className="text-[0.95rem] text-ink-2">{e.note}</p>}
                </li>
              ))}
            </ol>
            <form action={addOrderNote} className="flex gap-2 border-t border-line p-4">
              <input type="hidden" name="id" value={order.id} />
              <input name="note" required placeholder="Add an internal note" className="h-10 flex-1 rounded-full border border-line bg-transparent px-4 outline-none focus:border-accent" />
              <button className="h-10 rounded-full border border-line-strong px-4 text-sm hover:border-ink">Add</button>
            </form>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Customer">
            <div className="flex flex-col gap-1 p-5">
              <p className="text-xl">{order.customerName}</p>
              <a href={`tel:${order.phone}`} className="tabular-nums hover:text-accent">
                {order.phone}
              </a>
              {order.altPhone && (
                <a href={`tel:${order.altPhone}`} className="text-muted tabular-nums hover:text-accent">
                  {order.altPhone} (second)
                </a>
              )}
              {order.email && <a href={`mailto:${order.email}`} className="text-muted hover:text-accent">{order.email}</a>}
              <p className="mt-2 text-sm text-muted">
                {previousOrders > 0 ? `${previousOrders} earlier ${previousOrders === 1 ? "order" : "orders"} from this number` : "First order from this number"} · prefers{" "}
                {order.locale === "ar" ? "Arabic" : "English"}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 print:hidden">
                <a href={`tel:${order.phone}`} className="h-9 rounded-full bg-ink px-4 text-sm leading-9 text-bg hover:bg-accent hover:text-on-accent">
                  Call
                </a>
                <a
                  href={`https://wa.me/${intl}?text=${waText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 rounded-full border border-line-strong px-4 text-sm leading-9 hover:border-ink"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </Card>
          <Card title="Deliver to">
            <div className="flex flex-col gap-1 p-5" dir="auto">
              <p>{order.address}</p>
              <p>
                {order.city}, {governorateName(order.governorate, "en")} · {governorateName(order.governorate, "ar")}
              </p>
              {order.notes && <p className="mt-3 rounded-lg bg-bg-2/60 p-3 text-[0.95rem]">“{order.notes}”</p>}
            </div>
          </Card>
          <Card title="Payment">
            <p className="p-5">
              Cash on delivery · <span className="tabular-nums">{egp(order.total)}</span>
              <span className="block text-sm text-muted">
                {order.status === "delivered" ? "Collected" : order.status === "cancelled" || order.status === "returned" ? "Not collected" : "To collect"}
              </span>
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
