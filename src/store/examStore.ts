import { create } from 'zustand';
import type { Question, ExamResult, ExamQuestion } from '../types';
import { api, type SavedExam } from '../services/api';
import * as XLSX from 'xlsx';

interface ExamStore {
  questions: Question[];
  currentQuestionIndex: number;
  answers: Record<number, string>;
  startTime: string | null;
  timeLimit: number;
  mode: 'practice' | 'test';
  isComplete: boolean;
  questionStartTime: string | null;
  examTitle: string;
  savedExams: SavedExam[];
  currentExamFilename: string | null;
  
  setQuestions: (questions: Question[], title: string, filename?: string) => void;
  setMode: (mode: 'practice' | 'test') => void;
  setTimeLimit: (minutes: number) => void;
  setAnswer: (questionId: number, option: string) => void;
  nextQuestion: () => void;
  prevQuestion: () => void;
  goToQuestion: (index: number) => void;
  startExam: () => void;
  completeExam: () => ExamResult;
  resetExam: () => void;
  addToHistory: (result: ExamResult) => Promise<void>;
  deleteFromHistory: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  deleteMultipleFromHistory: (ids: string[]) => Promise<void>;
  loadSavedExams: () => Promise<void>;
  uploadExam: (file: File) => Promise<void>;
  loadExamFromSaved: (filename: string, title: string) => Promise<void>;
}

export const useExamStore = create<ExamStore>()((set, get) => ({
  questions: [],
  currentQuestionIndex: 0,
  answers: {},
  startTime: null,
  timeLimit: 180,
  mode: 'practice',
  isComplete: false,
  questionStartTime: null,
  examTitle: '',
  savedExams: [],
  currentExamFilename: null,

  setQuestions: (questions, title, filename) => set({ 
    questions, 
    examTitle: title,
    currentExamFilename: filename || null,
    currentQuestionIndex: 0,
    answers: {},
    isComplete: false,
  }),
  
  setMode: (mode) => set({ mode }),
  setTimeLimit: (minutes) => set({ timeLimit: minutes }),
  
  setAnswer: (questionId, option) => set((state) => ({
    answers: { ...state.answers, [questionId]: option },
  })),
  
  nextQuestion: () => set((state) => ({
    currentQuestionIndex: Math.min(state.currentQuestionIndex + 1, state.questions.length - 1),
    questionStartTime: new Date().toISOString(),
  })),
  
  prevQuestion: () => set((state) => ({
    currentQuestionIndex: Math.max(state.currentQuestionIndex - 1, 0),
    questionStartTime: new Date().toISOString(),
  })),
  
  goToQuestion: (index) => set((state) => ({
    currentQuestionIndex: Math.max(0, Math.min(index, state.questions.length - 1)),
    questionStartTime: new Date().toISOString(),
  })),
  
  startExam: () => set({
    startTime: new Date().toISOString(),
    questionStartTime: new Date().toISOString(),
    answers: {},
    currentQuestionIndex: 0,
    isComplete: false,
  }),
  
  completeExam: () => {
    const state = get();
    const endTime = new Date();
    const totalTime = state.startTime 
      ? Math.floor((endTime.getTime() - new Date(state.startTime).getTime()) / 1000)
      : 0;
    
    const questionResults = state.questions.map((q) => {
      const selectedOption = state.answers[q.id] || null;
      const isCorrect = selectedOption === q.options.find(o => o.isCorrect)?.letter;
      
      return {
        questionId: q.id,
        selectedOption,
        isCorrect,
        timeSpent: 0,
      };
    });
    
    const correctCount = questionResults.filter(r => r.isCorrect).length;
    const score = Math.round((correctCount / state.questions.length) * 100);
    
    const examQuestions: ExamQuestion[] = state.questions.map(q => ({
      id: q.id,
      question: q.question,
      options: q.options.map(o => ({
        letter: o.letter,
        text: o.text,
        explanation: o.explanation,
        isCorrect: o.isCorrect,
      })),
    }));

    const day = endTime.getDate();
    const month = endTime.getMonth() + 1;
    const year = endTime.getFullYear();
    const hours = endTime.getHours();
    const minutes = endTime.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const dateString = `${day}/${month}/${year}`;
    const timeString = `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
    
    const result: ExamResult = {
      id: Date.now().toString(),
      date: endTime.toISOString(),
      dateString,
      timeString,
      mode: state.mode,
      questions: questionResults,
      examQuestions,
      totalQuestions: state.questions.length,
      totalTime,
      score,
      passed: score >= 70,
      examTitle: state.examTitle,
    };
    
    set({ isComplete: true });
    
    return result;
  },
  
  resetExam: () => set({
    currentQuestionIndex: 0,
    answers: {},
    startTime: null,
    isComplete: false,
    questionStartTime: null,
  }),
  
  addToHistory: async (result) => {
    await api.saveHistory(result);
  },

  deleteFromHistory: async (id) => {
    await api.deleteHistory(id);
  },

  clearHistory: async () => {
    await api.clearHistory();
  },

  deleteMultipleFromHistory: async (ids) => {
    for (const id of ids) {
      await api.deleteHistory(id);
    }
  },

  loadSavedExams: async () => {
    const exams = await api.getExams();
    set({ savedExams: exams });
  },

  uploadExam: async (file) => {
    await api.uploadExam(file);
    await get().loadSavedExams();
  },

  loadExamFromSaved: async (filename, title) => {
    const blob = await api.getExamFile(filename);
    const file = new File([blob], filename, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    const reader = new FileReader();
    
    return new Promise<void>((resolve, reject) => {
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as string[][];
          
          const questions: Question[] = [];
          const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
          
          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row || !row[1]) continue;
            
            const questionId = parseInt(row[0]) || i;
            const questionText = String(row[1] || '').trim();
            
            if (!questionText) continue;
            
            const options: any[] = [];
            
            for (let j = 0; j < LETTERS.length; j++) {
              const optionIndex = 2 + (j * 2);
              const explanationIndex = 3 + (j * 2);
              
              const optionText = String(row[optionIndex] || '').trim();
              const explanationText = String(row[explanationIndex] || '').trim();
              
              if (optionText && optionText !== 'N/A') {
                const isCorrect = explanationText.toLowerCase().startsWith('correct');
                options.push({
                  letter: LETTERS[j],
                  text: optionText,
                  explanation: explanationText || '',
                  isCorrect,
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
          
          set({ 
            questions, 
            examTitle: title,
            currentExamFilename: filename,
            currentQuestionIndex: 0,
            answers: {},
            isComplete: false,
          });
          resolve();
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Error al leer el archivo'));
      reader.readAsBinaryString(file);
    });
  },
}));
