import * as XLSX from 'xlsx';
import type { Question, Option } from '../types';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

function isCorrectAnswer(text: string): boolean {
  if (!text) return false;
  const trimmed = text.trim().toLowerCase();
  return trimmed.startsWith('correct');
}

function cleanText(text: string | undefined | null): string {
  if (!text || text === 'N/A' || text.trim() === '') return '';
  return text.trim();
}

export function parseExcelFile(file: File): Promise<Question[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as string[][];
        
        if (jsonData.length < 2) {
          reject(new Error('El archivo no contiene datos'));
          return;
        }
        
        const questions: Question[] = [];
        
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row[1]) continue;
          
          const questionId = parseInt(row[0]) || i;
          const questionText = cleanText(row[1]);
          
          if (!questionText) continue;
          
          const options: Option[] = [];
          
          for (let j = 0; j < LETTERS.length; j++) {
            const optionIndex = 2 + (j * 2);
            const explanationIndex = 3 + (j * 2);
            
            const optionText = cleanText(row[optionIndex]);
            const explanationText = cleanText(row[explanationIndex]);
            
            if (optionText) {
              options.push({
                letter: LETTERS[j],
                text: optionText,
                explanation: explanationText || '',
                isCorrect: isCorrectAnswer(explanationText),
              });
            }
          }
          
          if (options.length > 0) {
            questions.push({
              id: questionId,
              question: questionText,
              options,
            });
          }
        }
        
        resolve(questions);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => reject(new Error('Error al leer el archivo'));
    reader.readAsBinaryString(file);
  });
}

export function getExamTitle(fileName: string): string {
  const name = fileName.replace(/\.[^/.]+$/, '');
  return name.replace(/[-_]/g, ' ');
}
