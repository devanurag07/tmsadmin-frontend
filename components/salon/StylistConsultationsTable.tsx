"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StylistConsultations } from "@/lib/api/salon/dashboard_api";

interface StylistConsultationsTableProps {
  rows: StylistConsultations[];
}

/** Unique customers and consultations per stylist for the dashboard's active date filter. */
export function StylistConsultationsTable({ rows }: StylistConsultationsTableProps) {
  const t = useTranslations();
  const totalCustomers = rows.reduce((sum, row) => sum + (row.unique_customers ?? 0), 0);
  const totalConsultations = rows.reduce((sum, row) => sum + row.consultations, 0);

  return (
    <div className="rounded-xl border bg-card p-6">
      <div className="mb-4">
        <h3 className="text-sm font-semibold">{t("stylistConsultationsTable.consultationsPerStylist")}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t("stylistConsultationsTable.uniqueCustomersAreMirrorSessionsOne")}
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("stylistConsultationsTable.stylist")}</TableHead>
            <TableHead className="text-right">{t("stylistConsultationsTable.uniqueCustomers")}</TableHead>
            <TableHead className="text-right">{t("stylistConsultationsTable.consultations")}</TableHead>
            <TableHead className="text-right">{t("stylistConsultationsTable.share")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.stylist_id}>
              <TableCell className="font-medium">
                <span className="flex items-center gap-2">
                  {row.name}
                  {!row.is_active ? (
                    <Badge variant="secondary" className="text-xs">
                      {t("stylistConsultationsTable.removed")}
                    </Badge>
                  ) : null}
                </span>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {row.unique_customers ?? 0}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {row.consultations}
              </TableCell>
              <TableCell className="text-right tabular-nums text-muted-foreground">
                {totalConsultations > 0
                  ? `${Math.round((row.consultations / totalConsultations) * 100)}%`
                  : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        {rows.length > 1 ? (
          <TableFooter>
            <TableRow>
              <TableCell className="font-medium">{t("stylistConsultationsTable.total")}</TableCell>
              <TableCell className="text-right tabular-nums">{totalCustomers}</TableCell>
              <TableCell className="text-right tabular-nums">{totalConsultations}</TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        ) : null}
      </Table>
    </div>
  );
}
