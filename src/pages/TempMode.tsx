import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { linkify } from '../utils/linkify';
import { useNavigate } from 'react-router-dom';
import { useExamStore } from '../store/examStore';
import { CheckCircle, XCircle, ArrowRight, ArrowLeft, BookOpen } from 'lucide-react';
import clsx from 'clsx';

export default function PracticeMode() {
  const navigate = useNavigate();
  const {
    questions,
    currentQuestionIndex,
    answers,
    setAnswer,
    nextQuestion,
    prevQuestion,
    completeExam,
    addToHistory,
  } = useExamStore();

  const [showFeedback, setShowFeedback] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const currentQuestion = questions[currentQuestionIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : null;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const isFirstQuestion = currentQuestionIndex === 0;

  useEffect(() => {
    if (!currentAnswer) {
      setShowFeedback(false);
      setSelectedOption(null);
    }
  }, [currentQuestionIndex]);

  if (!currentQuestion) return null;

  const handleSelectOption = (optionLetter: string) => {
    if (!showFeedback) {
      setSelectedOption(optionLetter);
    }
  };

  const handleSubmitAnswer = () => {
    if (selectedOption) {
      setAnswer(currentQuestion.id, selectedOption);
      setShowFeedback(true);
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      const result = completeExam();
      addToHistory(result);
      navigate('/results');
    } else {
      nextQuestion();
    }
  };

  const getOptionStyle = (optionLetter: string) => {
    const isSelected = selectedOption === optionLetter;
    const option = currentQuestion.options.find(o => o.letter === optionLetter);
    const isCorrect = option?.isCorrect;

    if (!showFeedback) {
      return isSelected
        ? 'border-primary bg-primary/10 ring-2 ring-primary'
        : 'border-gray-200 hover:border-primary/50';
    }

    if (isCorrect) {
      return 'border-success bg-success/10';
    }

    if (isSelected && !isCorrect) {
      return 'border-error bg-error/10';
    }

    return 'border-gray-200 opacity-60';
  };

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
          <div className="text-sm text-text-secondary">
            Pregunta {currentQuestionIndex + 1} de {questions.length}
          </div>
        </div>
      </header>

      <div className="bg-primary py-2">
        <div
          className="max-w-4xl mx-auto px-4 bg-primary"
          style={{ height: '4px' }}
        >
          <div
            className="h-full bg-white transition-all duration-300"
            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 py-8">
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
            
            const isSelected = selectedOption === option.letter;
            const isCorrect = option.isCorrect;
            
            return (
              <button
                key={option.letter}
                onClick={() => handleSelectOption(option.letter)}
                disabled={showFeedback}
                className={clsx(
                  'w-full text-left p-4 rounded-xl border-2 transition-all',
                  getOptionStyle(option.letter),
                  !showFeedback && 'cursor-pointer',
                  showFeedback && 'cursor-default'
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={clsx(
                    'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm',
                    isSelected && !showFeedback && 'bg-primary text-white',
                    showFeedback && isCorrect && 'bg-success text-white',
                    showFeedback && isSelected && !isCorrect && 'bg-error text-white',
                    !isSelected && !showFeedback && 'bg-gray-100 text-text-secondary'
                  )}>
                    {option.letter}
                  </span>
                  <div className="flex-1">
                    <p className="text-text-primary">{option.text}</p>
                    
                    {showFeedback && (
                      <div className={clsx(
                        'mt-3 p-3 rounded-lg text-sm',
                        isCorrect ? 'bg-success/10 text-success' : 'bg-gray-50 text-text-secondary'
                      )}>
                        <div className="flex items-center gap-2 mb-1">
                          {isCorrect ? (
                            <><CheckCircle size={16} /> <span className="font-medium">Correcta</span></>
                          ) : (
                            <><XCircle size={16} /> <span className="font-medium">Incorrecta</span></>
                          )}
                        </div>
                        {option.explanation && (
                          <div className="mt-1 text-text-secondary text-sm">
                            <ReactMarkdown
                              components={{
                                a: ({ ...props }: any) => (
                                  <a
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary underline"
                                    {...props}
                                  />
                                ),
                              }}
                            >
                              {linkify(option.explanation)}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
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

          {!showFeedback ? (
            <button
              onClick={handleSubmitAnswer}
              disabled={!selectedOption}
              className={clsx(
                'flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
                selectedOption
                  ? 'bg-primary text-white hover:bg-primary-hover'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              )}
            >
              Verificar respuesta
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover transition-colors"
            >
              {isLastQuestion ? 'Ver resultados' : 'Siguiente pregunta'}
              <ArrowRight size={20} />
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
