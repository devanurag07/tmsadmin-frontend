"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Loader2, Phone } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateSalonPhoneCountry, type SalonData } from "@/lib/api/salon/salon_api";
import { PHONE_COUNTRIES, countryFlag, phoneCountryLabel } from "@/lib/phone-countries";

const AUTO = "auto";

interface PhoneCountrySectionProps {
  /** Saved setting: "" means automatic. */
  value: string;
  /** What automatic resolves to (from the salon's state/city, else India). */
  effective?: string;
  onChange: (salon: SalonData) => void;
  disabled?: boolean;
}

/**
 * Instant-save: which country code the phone field opens on when customers
 * download their report from the QR code.
 */
export function PhoneCountrySection({ value, effective, onChange, disabled }: PhoneCountrySectionProps) {
  const t = useTranslations("phoneCountrySection");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = async (next: string) => {
    setSaving(true);
    setError(null);
    try {
      const response = await updateSalonPhoneCountry(next === AUTO ? "" : next);
      if (!response.success || !response.data) {
        setError(t("saveFailed"));
        return;
      }
      onChange(response.data);
    } catch {
      setError(t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium">
            <Phone className="h-4 w-4" />
            {t("title")}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex items-center gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <Select value={value || AUTO} onValueChange={(v) => void handleChange(v)} disabled={disabled || saving}>
            <SelectTrigger className="w-full sm:w-[280px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value={AUTO}>
                {t("automatic", { country: effective ? phoneCountryLabel(effective) : "🇮🇳 India (+91)" })}
              </SelectItem>
              {PHONE_COUNTRIES.map((c) => (
                <SelectItem key={c.iso} value={c.iso}>
                  {countryFlag(c.iso)} {c.name} (+{c.dial})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
