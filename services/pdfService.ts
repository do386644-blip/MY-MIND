
import { jsPDF } from 'jspdf';
import { Series, Episode } from '../types';

export const pdfService = {
  downloadSeries: (series: Series) => {
    const doc = new jsPDF();
    const margin = 20;
    let y = 30;

    const checkPage = (height: number) => {
      if (y + height > 270) {
        doc.addPage();
        y = 30;
      }
    };

    // --- Title Page ---
    doc.setFillColor(15, 0, 0); // Fundo vermelho escuro profundo
    doc.rect(0, 0, 210, 297, 'F');
    doc.setTextColor(220, 38, 38); // Red-600
    doc.setFontSize(36);
    doc.setFont('helvetica', 'bold');
    doc.text(series.title.toUpperCase(), 105, 100, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setTextColor(180, 180, 180);
    doc.text(series.isPartial ? 'EMERGENCY RED PARTIAL BACKUP' : 'COMPLETE CRIMSON SERIES BIBLE', 105, 115, { align: 'center' });
    
    doc.setFontSize(10);
    doc.text(`A Script Taurus Crimson Production`, 105, 260, { align: 'center' });
    doc.text(`Session IP: ${series.userIp} | Date: ${new Date().toLocaleString()}`, 105, 270, { align: 'center' });
    
    doc.addPage();
    doc.setTextColor(0, 0, 0);

    // --- Synopsis ---
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('I. SYNOPSIS', margin, y);
    y += 15;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'italic');
    const synLines = doc.splitTextToSize(series.synopsis || "No synopsis available yet.", 170);
    doc.text(synLines, margin, y);
    y += (synLines.length * 7) + 20;

    // --- Episodes ---
    doc.addPage();
    y = 30;
    doc.setFontSize(22);
    doc.text('II. GENERATED SCRIPTS', margin, y);
    y += 20;

    series.seasons.forEach(season => {
      season.episodes.forEach(ep => {
        checkPage(50);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(220, 38, 38); // Red
        doc.text(`Episode ${ep.number}: ${ep.title}`, margin, y);
        y += 8;
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Word Count: ${ep.totalWordCount} | Taurus Engine Crimson`, margin, y);
        y += 12;

        ep.scenes.forEach(scene => {
          checkPage(40);
          doc.setTextColor(0);
          doc.setFont('courier', 'bold');
          doc.text(`SCENE ${scene.number}`, margin, y);
          y += 8;
          doc.setFont('courier', 'normal');
          doc.setFontSize(10);
          const scLines = doc.splitTextToSize(scene.content, 170);
          doc.text(scLines, margin, y);
          y += (scLines.length * 5) + 15;
        });
        
        doc.addPage();
        y = 30;
      });
    });

    const fileName = series.isPartial 
      ? `BACKUP_RED_${series.title.replace(/\s+/g, '_')}_${Date.now()}.pdf`
      : `${series.title.replace(/\s+/g, '_')}_CRIMSON_COMPLETE.pdf`;
      
    doc.save(fileName);
  },

  downloadEpisode: (seriesTitle: string, episode: Episode) => {
    const doc = new jsPDF();
    const margin = 20;
    let y = 30;
    const checkPage = (height: number) => { if (y + height > 270) { doc.addPage(); y = 30; } };

    doc.setFontSize(24);
    doc.text(seriesTitle.toUpperCase(), margin, y);
    y += 15;
    doc.setFontSize(18);
    doc.text(`EPISODE ${episode.number}: ${episode.title}`, margin, y);
    y += 20;

    episode.scenes.forEach(scene => {
      checkPage(40);
      doc.setFont('courier', 'bold');
      doc.text(`SCENE ${scene.number}`, margin, y);
      y += 10;
      doc.setFont('courier', 'normal');
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(scene.content, 170);
      doc.text(lines, margin, y);
      y += (lines.length * 5) + 20;
    });

    doc.save(`${seriesTitle}_Ep${episode.number}.pdf`);
  }
};
