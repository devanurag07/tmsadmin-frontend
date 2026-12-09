"use client";

import { useTranslations } from "next-intl";
import { useApiMessage } from "@/lib/i18n/use-api-message";
import { useState } from "react";
import { Loader2, Tag } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { updateSalonShowPricing } from "@/lib/api/salon/salon_api";

interface PricingToggleSectionProps {
  value: boolean;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
}

/**
 * Instant-save toggle for whether the mirror kiosk shows product prices.
 */
export function PricingToggleSection({
  value,
  onChange,
  disabled,
}: PricingToggleSectionProps) {
  const t = useTranslations();
  const apiMessage = useApiMessage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggle = async (enabled: boolean) => {
    setSaving(true);
    setError(null);
    try {
      const response = await updateSalonShowPricing(enabled);
      if (!response.success) {
        setError(apiMessage(response.message, "toasts.failedToSavePricingSetting"));
        return;
      }
      onChange(enabled);
    } catch {
      setError(t("toasts.failedToSavePricingSetting"));
    } finally {
      setSaving(false);
    }
  };

  const busy = disabled || saving;

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium">
            <Tag className="h-4 w-4" />
            {t("pricingToggleSection.productPricing")}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("pricingToggleSection.whenOffTheMirrorKioskHides")}
          </p>
        </div>
        <div className="flex items-center gap-2 pt-0.5">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <Switch
            id="show-pricing"
            checked={value}
            disabled={busy}
            onCheckedChange={(enabled) => void handleToggle(enabled)}
          />
          <Label htmlFor="show-pricing" className="text-sm">
            {value ? t("pricingToggleSection.on") : t("pricingToggleSection.off")}
          </Label>
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
