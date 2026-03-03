import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExamStore } from '../store/examStore';
import { api } from '../services/api';
import { Clock, ArrowRight, ArrowLeft, BookOpen, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';

export default function TestMode() {
  const navigate = useNavigate();
  const {
    questions,
    currentQuestionIndex,
    answers,
    setAnswer,
    nextQuestion,
    prevQuestion,
    goToQuestion,
    completeExam,
    addToHistory,
    startTime,
    timeLimit,
  } = useExamStore();

  const [timeRemaining, setTimeRemaining] = useState(timeLimit * 60);
  const [showConfirm, setShowConfirm] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const currentAnswer = useMemo(() => {
    return currentQuestion ? answers[currentQuestion.id] : null;
  }, [answers, currentQuestion]);
  
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const isFirstQuestion = currentQuestionIndex === 0;

  useEffect(() => {
    if (!startTime) {
      navigate('/');
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - new Date(startTime).getTime()) / 1000);
      const remaining = Math.max(0, timeLimit * 60 - elapsed);
      
      setTimeRemaining(remaining);
      
      if (remaining <= 0) {
        handleSubmitExam();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, timeLimit, navigate]);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (optionLetter: string) => {
    setAnswer(currentQuestion.id, optionLetter);
  };

  const handleSubmitExam = useCallback(async () => {
    const result = completeExam();
    await api.saveHistory(result);
    navigate('/results');
  }, [completeExam, navigate]);

  if (!currentQuestion) return null;

  const answeredCount = Object.keys(answers).length;
  const progressPercent = (answeredCount / questions.length) * 100;
  const isLowTime = timeRemaining < 300;

  return (
    <div className="min-h-screen bg-light-bg">
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="text-xl font-bold text-primary flex items-center gap-2"
          >
            <BookOpen size={24} />
            Exam Creator
          </button>
          
          <div className={clsx(
            'flex items-center gap-2 px-4 py-2 rounded-lg',
            isLowTime ? 'bg-error/10 text-error' : 'bg-gray-100 text-text-primary'
          )}>
            <Clock size={20} />
            <span className="font-mono font-semibold">{formatTime(timeRemaining)}</span>
          </div>
        </div>
      </header>

      <div className="bg-primary py-2">
        <div className="max-w-4xl mx-auto px-4" style={{ height: '4px' }}>
          <div
            className="h-full bg-white transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-between text-sm">
          <span className="text-text-secondary">
            Pregunta {currentQuestionIndex + 1} de {questions.length}
          </span>
          <span className="text-text-secondary">
            Respondidas: {answeredCount}/{questions.length}
          </span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-4 flex gap-2 overflow-x-auto">
        {questions.map((q, idx) => {
          const isAnswered = answers[q.id] !== undefined;
          const isCurrent = idx === currentQuestionIndex;
          
          return (
            <button
              key={q.id}
              onClick={() => goToQuestion(idx)}
              className={clsx(
                'flex-shrink-0 w-10 h-10 rounded-lg text-sm font-medium transition-all',
                isCurrent && 'ring-2 ring-primary ring-offset-2',
                isAnswered ? 'bg-success text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
              )}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <main className="max-w-3xl mx-auto px-4 pb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-lg font-medium text-text-secondary mb-2">
            Pregunta {currentQuestion.id}
          </h2>
          <p className="text-text-primary text-lg leading-relaxed whitespace-pre-wrap">
            {currentQuestion.question}
          </p>
        </div>

        <div className="space-y-3 mb-8">
          {currentQuestion.options.map((option) => {
            if (!option.text) return null;
            
            const isSelected = currentAnswer === option.letter;
            
            return (
              <button
                key={option.letter}
                onClick={() => handleSelectOption(option.letter)}
                className={clsx(
                  'w-full text-left p-4 rounded-xl border-2 transition-all',
                  isSelected
                    ? 'border-primary bg-primary/10 ring-2 ring-primary'
                    : 'border-gray-200 hover:border-primary/50'
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={clsx(
                    'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm',
                    isSelected ? 'bg-primary text-white' : 'bg-gray-100 text-text-secondary'
                  )}>
                    {option.letter}
                  </span>
                  <p className="text-text-primary">{option.text}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-between gap-4">
          <button
            onClick={prevQuestion}
            disabled={isFirstQuestion}
            className={clsx(
              'flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
              isFirstQuestion
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gray-100 text-text-primary hover:bg-gray-200'
            )}
          >
            <ArrowLeft size={20} />
            Anterior
          </button>

          <div className="flex gap-3">
            <button
              onClick={() => setShowConfirm(true)}
              className="flex items-center gap-2 px-6 py-3 bg-error text-white rounded-lg font-medium hover:bg-error/90 transition-colors"
            >
              Terminar examen
            </button>

            <button
              onClick={nextQuestion}
              disabled={isLastQuestion}
              className={clsx(
                'flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
                isLastQuestion
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-primary text-white hover:bg-primary-hover'
              )}
            >
              {isLastQuestion ? 'Última pregunta' : 'Siguiente'}
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </main>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle size={24} className="text-error" />
              <h3 className="text-xl font-bold text-text-primary">¿Terminar examen?</h3>
            </div>
            <p className="text-text-secondary mb-4">
              ¿Estás seguro de que quieres terminar el examen? 
              {answeredCount < questions.length && (
                <span className="block mt-2 text-error">
                  Tienes {questions.length - answeredCount} preguntas sin responder.
                </span>
              )}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 bg-gray-100 text-text-primary rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmitExam}
                className="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition-colors"
              >
                Terminar y ver resultados
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
