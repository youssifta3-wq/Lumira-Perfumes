import { requireAdmin } from "@/lib/auth";
import { inboxCounts, statusCounts } from "@/lib/admin-data";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [counts, inbox] = await Promise.all([statusCounts(), inboxCounts()]);
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      <AdminNav email={admin.email} pending={counts.pending ?? 0} reviews={inbox.reviews} messages={inbox.messages} />
      <div className="min-w-0 px-5 pt-6 pb-24 md:px-10 md:pt-10">{children}</div>
    </div>
  );
}
