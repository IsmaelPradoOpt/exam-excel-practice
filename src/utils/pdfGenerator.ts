import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ExamResult, Question } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export function generatePDF(result: ExamResult, questions: Question[]): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  
  doc.setFontSize(20);
  doc.setTextColor(40, 40, 40);
  doc.text('Resultados del Examen', pageWidth / 2, 20, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text(result.examTitle, pageWidth / 2, 30, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text(`Fecha: ${format(result.date, 'PPP', { locale: es })}`, 14, 45);
  doc.text(`Modo: ${result.mode === 'practice' ? 'Práctica' : 'Test'}`, 14, 52);
  
  const scoreColor: [number, number, number] = result.passed ? [28, 185, 82] : [221, 29, 33];
  doc.setFillColor(...scoreColor);
  doc.circle(pageWidth - 30, 50, 12, 'F' as never);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(`${result.score}%`, pageWidth - 30, 53, { align: 'center' });
  
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(11);
  doc.text(`Puntuación: ${result.score}%`, pageWidth - 70, 45);
  doc.text(`Preguntas correctas: ${result.questions.filter(q => q.isCorrect).length}/${result.totalQuestions}`, pageWidth - 70, 52);
  doc.text(`Tiempo: ${Math.floor(result.totalTime / 60)}:${(result.totalTime % 60).toString().padStart(2, '0')}`, pageWidth - 70, 59);
  
  doc.setFontSize(14);
  doc.setTextColor(40, 40, 40);
  doc.text('Detalle de Respuestas', 14, 75);
  
  const tableData = result.questions.map((q, index) => {
    const question = questions.find(ques => ques.id === q.questionId);
    const correctOption = question?.options.find(o => o.isCorrect)?.letter || '-';
    const isSkipped = q.selectedOption === 'SKIPPED';
    const selectedDisplay = isSkipped ? 'Saltada' : (q.selectedOption || 'Sin responder');
    const status = q.isCorrect ? '✓' : (isSkipped ? 'S' : '✗');
    return [
      `${index + 1}`,
      `Pregunta ${q.questionId}`,
      selectedDisplay,
      correctOption,
      status
    ];
  });
  
  autoTable(doc, {
    startY: 80,
    head: [['#', 'Pregunta', 'Tu respuesta', 'Correcta', 'Estado']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [164, 53, 240],
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250],
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 4) {
        const text = data.cell.raw as string;
        if (text === '✓') {
          data.cell.styles.textColor = [28, 185, 82];
        } else if (text === '✗') {
          data.cell.styles.textColor = [221, 29, 33];
        } else if (text === 'S') {
          data.cell.styles.textColor = [220, 180, 0];
        }
      }
    },
  });
  
  let yPos = (doc as any).lastAutoTable.finalY + 15;
  
  if (yPos > 250) {
    doc.addPage();
    yPos = 20;
  }
  
  doc.setFontSize(14);
  doc.text('Respuestas Detalladas', 14, yPos);
  yPos += 10;
  
  result.questions.forEach((q, index) => {
    if (yPos > 270) {
      doc.addPage();
      yPos = 20;
    }
    
    const question = questions.find(ques => ques.id === q.questionId);
    if (!question) return;
    
    const isSkipped = q.selectedOption === 'SKIPPED';
    const statusColor = q.isCorrect ? [28, 185, 82] : (isSkipped ? [220, 180, 0] : [221, 29, 33]);
    const statusText = isSkipped ? ' (SALTADA)' : (q.isCorrect ? ' (CORRECTA)' : ' (INCORRECTA)');
    
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.setFont('helvetica', 'bold');
    doc.text(`${index + 1}. Pregunta ${q.questionId}${statusText}`, 14, yPos);
    yPos += 5;
    
    doc.setFont('helvetica', 'normal');
    const questionLines = doc.splitTextToSize(question.question.substring(0, 200), pageWidth - 28);
    doc.text(questionLines, 14, yPos);
    yPos += questionLines.length * 5;
    
    question.options.forEach(opt => {
      const isSelected = opt.letter === q.selectedOption;
      const prefix = isSelected ? '► ' : '  ';
      const optStatus = opt.isCorrect ? ' (Correcta)' : (isSelected ? ' (Tu respuesta)' : '');
      
      if (opt.isCorrect) {
        doc.setTextColor(28, 185, 82);
      } else if (isSelected) {
        doc.setTextColor(221, 29, 33);
      } else {
        doc.setTextColor(100, 100, 100);
      }
      
      const optText = doc.splitTextToSize(`${prefix}${opt.letter}. ${opt.text.substring(0, 100)}${optStatus}`, pageWidth - 28);
      doc.text(optText, 14, yPos);
      yPos += optText.length * 4;
    });
    
    yPos += 5;
  });
  
  doc.save(`resultado-${result.examTitle.replace(/\s+/g, '-')}-${format(result.date, 'yyyy-MM-dd')}.pdf`);
}
