import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/admin/ui";
import { SettingsForm, PasswordForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader eyebrow="Store" title="Settings" />
      <SettingsForm settings={settings} />
      <div className="mt-10 max-w-xl">
        <PasswordForm />
      </div>
    </>
  );
}
