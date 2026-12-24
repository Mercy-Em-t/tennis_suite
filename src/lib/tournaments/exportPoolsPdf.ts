import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportPoolsToPDF(params: {
  tournamentName: string;
  category: string;
  version: string;
  pools: any[];
}) {
  const { tournamentName, category, version, pools } = params;
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(`${tournamentName} - ${category} Pools (${version})`, 14, 22);

  pools.forEach((pool, index) => {
    const startY = index === 0 ? 30 : (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(14);
    doc.text(`${pool.name}`, 14, startY);
    autoTable(doc, {
      startY: startY + 5,
      head: [['Seed', 'Team Name', 'Status']],
      body: (pool.poolTeams || []).map((pt: any) => [
        pt.seed,
        pt.team.franchiseName,
        pt.isLateAssign ? 'LATE' : 'STANDARD',
      ]),
    });
  });

  doc.save(`${tournamentName}_pools.pdf`);
}
