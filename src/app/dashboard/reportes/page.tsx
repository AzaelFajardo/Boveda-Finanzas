import { getReportesAnuales } from "@/actions/reportes";
import { ReportesContainer } from "@/components/reportes/ReportesContainer";

export const metadata = {
  title: "REPORTES",
};

export default async function ReportesPage() {
  const { data: reportes = [] } = await getReportesAnuales();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">REPORTES</h1>
      </div>
      
      <ReportesContainer reportesIniciales={reportes || []} />
    </div>
  );
}
