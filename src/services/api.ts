const API_BASE = '/api';

export interface SavedExam {
  id: string;
  name: string;
  filename: string;
  size: number;
  createdAt: string;
}

export interface ExamHistory {
  id: string;
  date: string;
  dateString: string;
  timeString: string;
  mode: 'practice' | 'test';
  questions: any[];
  examQuestions: any[];
  totalQuestions: number;
  totalTime: number;
  score: number;
  passed: boolean;
  examTitle: string;
}

export const api = {
  async getExams(): Promise<SavedExam[]> {
    const res = await fetch(`${API_BASE}/exams`);
    return res.json();
  },

  async uploadExam(file: File): Promise<{ filename: string; originalName: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/exams`, {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  async getExamFile(filename: string): Promise<Blob> {
    const res = await fetch(`${API_BASE}/exams/${filename}`);
    return res.blob();
  },

  async deleteExam(filename: string): Promise<void> {
    await fetch(`${API_BASE}/exams/${filename}`, {
      method: 'DELETE',
    });
  },

  async getHistory(): Promise<ExamHistory[]> {
    const res = await fetch(`${API_BASE}/history`);
    return res.json();
  },

  async saveHistory(result: ExamHistory): Promise<{ id: string }> {
    const res = await fetch(`${API_BASE}/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result),
    });
    return res.json();
  },

  async deleteHistory(id: string): Promise<void> {
    await fetch(`${API_BASE}/history/${id}`, {
      method: 'DELETE',
    });
  },

  async clearHistory(): Promise<void> {
    await fetch(`${API_BASE}/history`, {
      method: 'DELETE',
    });
  },
};
