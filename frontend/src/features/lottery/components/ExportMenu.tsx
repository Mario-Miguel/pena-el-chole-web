import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportCsv, exportPdf } from "../export";
import { lotteryYears } from "../logic";
import type { Lottery, TicketBook } from "../types";

/** Exportar a CSV o PDF, todas las campañas o las de un año. */
export function ExportMenu({ loterias, talonarios }: { loterias: readonly Lottery[]; talonarios: readonly TicketBook[] }) {
  const anios = lotteryYears(loterias);
  const pdf = (anio: number | null) => {
    if (!exportPdf(loterias, talonarios, anio)) toast.error("El navegador ha bloqueado la ventana del PDF");
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline"><FileDown /> Exportar</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel className="text-[11px] uppercase text-muted-foreground">Formato CSV</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => exportCsv(loterias, talonarios, null)}><FileSpreadsheet /> CSV — Todas</DropdownMenuItem>
        {anios.map(a => (
          <DropdownMenuItem key={`csv-${a}`} onSelect={() => exportCsv(loterias, talonarios, a)}><FileSpreadsheet /> CSV — {a}</DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-[11px] uppercase text-muted-foreground">Formato PDF</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => pdf(null)}><FileText /> PDF — Todas</DropdownMenuItem>
        {anios.map(a => (
          <DropdownMenuItem key={`pdf-${a}`} onSelect={() => pdf(a)}><FileText /> PDF — {a}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
