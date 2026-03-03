import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExamStore } from '../store/examStore';
import { api, type ExamHistory } from '../services/api';
import { ArrowLeft, Download, FileText, CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { generatePDF } from '../utils/pdfGenerator';

export default function Results() {
  const navigate = useNavigate();
  const { questions } = useExamStore();
  const [latestResult, setLatestResult] = useState<ExamHistory | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLatestResult();
  }, []);

  const loadLatestResult = async () => {
    try {
      const history = await api.getHistory();
      if (history.length > 0) {
        setLatestResult(history[0]);
      }
    } catch (error) {
      console.error('Error loading result:', error);
    } finally {
      setLoading(false);
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-light-bg flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }
  
  if (!latestResult) {
    return (
      <div className="min-h-screen bg-light-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-text-secondary mb-4">No hay resultados disponibles</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const handleExportPDF = () => {
    generatePDF(latestResult as any, latestResult.examQuestions as any);
  };
  
  const examQuestions = latestResult.examQuestions || [];
  
  return (
    <div className="min-h-screen bg-light-bg">
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="text-xl font-bold text-primary flex items-center gap-2"
          >
            <FileText size={24} />
            Exam Creator
          </button>
        </div>
      </header>
      
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-text-primary mb-2">Resultados del Examen</h1>
              <p className="text-text-secondary">{latestResult.examTitle}</p>
              <p className="text-sm text-text-secondary">
                {latestResult.dateString} - {latestResult.timeString}
              </p>
            </div>
            <div className={clsx(
              'w-24 h-24 rounded-full flex items-center justify-center',
              latestResult.passed ? 'bg-success/10' : 'bg-gray-100'
            )}>
              <span className={clsx(
                'text-3xl font-bold',
                latestResult.passed ? 'text-success' : 'text-text-secondary'
              )}>
                {latestResult.score}%
              </span>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-success">
                {latestResult.questions.filter((q: any) => q.isCorrect).length}
              </p>
              <p className="text-sm text-text-secondary">Correctas</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-error">
                {latestResult.questions.filter((q: any) => !q.isCorrect).length}
              </p>
              <p className="text-sm text-text-secondary">Incorrectas</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-text-primary flex items-center justify-center gap-1">
                <Clock size={20} />
                {Math.floor(latestResult.totalTime / 60)}:{(latestResult.totalTime % 60).toString().padStart(2, '0')}
              </p>
              <p className="text-sm text-text-secondary">Tiempo</p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <button
              onClick={handleExportPDF}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover transition-colors"
            >
              <Download size={20} />
              Exportar PDF
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 text-text-primary rounded-lg font-medium hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft size={20} />
              Nuevo examen
            </button>
          </div>
        </div>
        
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-text-primary">Detalle de respuestas</h2>
          {latestResult.questions.map((result: any) => {
            const question = examQuestions.find((q: any) => q.id === result.questionId);
            if (!question) return null;
            
            return (
              <div key={result.questionId} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-start gap-3 mb-4">
                  <span className={clsx(
                    'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm',
                    result.isCorrect ? 'bg-success text-white' : 'bg-error text-white'
                  )}>
                    {result.isCorrect ? <CheckCircle size={16} /> : <XCircle size={16} />}
                  </span>
                  <div className="flex-1">
                    <p className="text-text-secondary text-sm mb-1">Pregunta {result.questionId}</p>
                    <p className="text-text-primary">{question.question.substring(0, 150)}...</p>
                  </div>
                </div>
                
                <div className="ml-11 space-y-2">
                  {question.options.map((opt: any) => {
                    if (!opt.text) return null;
                    const isSelected = result.selectedOption === opt.letter;
                    const isCorrect = opt.isCorrect;
                    
                    return (
                      <div key={opt.letter} className={clsx(
                        'p-3 rounded-lg text-sm',
                        isCorrect ? 'bg-success/10 text-success' : 
                        isSelected ? 'bg-error/10 text-error' : 'bg-gray-50 text-text-secondary'
                      )}>
                        <span className="font-medium">{opt.letter}.</span> {opt.text.substring(0, 80)}...
                        {isCorrect && ' (Correcta)'}
                        {isSelected && !isCorrect && ' (Tu respuesta)'}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
