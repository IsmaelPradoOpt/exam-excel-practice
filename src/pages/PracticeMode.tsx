import { useState, useEffect, useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { linkify } from '../utils/linkify';
import { useNavigate } from 'react-router-dom';
import { useExamStore } from '../store/examStore';
import { api } from '../services/api';
import ChatAssistant from '../components/ChatAssistant';
import type { ChatMessage, ChatConfig } from '../components/ChatAssistant';
import { ai } from '../services/ai';
import { CheckCircle, XCircle, ArrowRight, ArrowLeft, BookOpen, AlertTriangle, Flag, Check, MessageCircle } from 'lucide-react';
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
    goToQuestion,
    completeExam,
  } = useExamStore();

  const [showConfirm, setShowConfirm] = useState(false);
  const [verifiedQuestions, setVerifiedQuestions] = useState<Set<number>>(new Set());

  // chat sidebar state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatConfig, setChatConfig] = useState<ChatConfig>({
    model: 'gpt-oss-120b',
    temperature: 0.2,
    top_p: 1,
    reasoning_effort: 'medium',
  });
  const [chatRole, setChatRole] = useState<'genai' | 'aws'>('genai');
  const [chatIsLoading, setChatIsLoading] = useState(false);
  const autoSentRef = useRef<Set<number>>(new Set());


  const currentQuestion = questions[currentQuestionIndex];
  const savedAnswer = useMemo(() => {
    return currentQuestion ? answers[currentQuestion.id] : null;
  }, [answers, currentQuestion]);
  
  const isVerified = !!(savedAnswer && verifiedQuestions.has(currentQuestion?.id || 0));
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const isFirstQuestion = currentQuestionIndex === 0;

  const answeredCount = Object.keys(answers).length;
  const progressPercent = (answeredCount / questions.length) * 100;

  useEffect(() => {
    // Reset verification state when changing questions
  }, [currentQuestionIndex]);

  if (!currentQuestion) return null;

  const handleSelectOption = (optionLetter: string) => {
    // Only allow selection if not yet verified
    if (!isVerified) {
      setAnswer(currentQuestion.id, optionLetter);
    }
  };

  const handleVerify = () => {
    if (savedAnswer) {
      setVerifiedQuestions(prev => new Set([...prev, currentQuestion.id]));
    }
  };

  const handleNext = async () => {
    if (isLastQuestion) {
      const result = completeExam();
      await api.saveHistory(result);
      navigate('/results');
    } else {
      nextQuestion();
    }
  };

  const handleSkip = async () => {
    if (!savedAnswer) {
      setAnswer(currentQuestion.id, 'SKIPPED');
    }
    if (isLastQuestion) {
      const result = completeExam();
      await api.saveHistory(result);
      navigate('/results');
    } else {
      nextQuestion();
    }
  };

  const handleConfirmEnd = async () => {
    const result = completeExam();
    await api.saveHistory(result);
    navigate('/results');
  };

  const handleSendChat = async (content: string) => {
    const userMsg: ChatMessage = { role: 'user', content };
    setChatMessages(prev => [...prev, userMsg]);
    setChatIsLoading(true);
    try {
      // create assistant message placeholder
      const assistantPlaceholder: ChatMessage = { role: 'assistant', content: '' };
      setChatMessages(prev => [...prev, assistantPlaceholder]);

      // consume stream and update message content in real-time
      let fullContent = '';
      const stream = ai.streamChatCompletion({
        messages: [...chatMessages, userMsg],
        model: chatConfig.model,
        max_completion_tokens: 1024,
        temperature: chatConfig.temperature,
        top_p: chatConfig.top_p,
        reasoning_effort: chatConfig.reasoning_effort,
        stream: true,
      });

      for await (const chunk of stream) {
        fullContent += chunk;
        setChatMessages(prev => {
          const updated = [...prev];
          if (updated[updated.length - 1]?.role === 'assistant') {
            updated[updated.length - 1] = { role: 'assistant', content: fullContent };
          }
          return updated;
        });
      }
    } catch (error: any) {
      console.error(error);
      const errorMsg = error?.status === 429 
        ? '❌ Límite de tokens alcanzado. Por favor, intenta más tarde.'
        : `❌ Error: ${error.message || 'No se pudo conectar con la IA'}`;
      setChatMessages(prev => [...prev, { role: 'assistant', content: errorMsg }]);
    } finally {
      setChatIsLoading(false);
    }
  };

  // automatically send explanation when a verified answer is incorrect
  useEffect(() => {
    if (
      isVerified &&
      savedAnswer &&
      !questions.find(q => q.id === currentQuestion.id)?.options.find(o => o.letter === savedAnswer)?.isCorrect
    ) {
      if (!autoSentRef.current.has(currentQuestion.id)) {
        autoSentRef.current.add(currentQuestion.id);
        const questionText = currentQuestion.question;
        const optionsText = currentQuestion.options
          .map(o => `**${o.letter}:** ${o.text}${o.isCorrect ? ' ✅ (CORRECTA)' : ''}`)
          .join('\n\n');
        const selectedOption = currentQuestion.options.find(o => o.letter === savedAnswer);
        const correctOption = currentQuestion.options.find(o => o.isCorrect);
        
        const prompt = `El usuario respondió **${savedAnswer}** (${selectedOption?.text}) a la siguiente pregunta y es **INCORRECTA**:\n\n**Pregunta:** ${questionText}\n\n**Opciones:**\n${optionsText}\n\n**Respuesta correcta:** ${correctOption?.letter} - ${correctOption?.text}\n\nPor favor, explica en detalle por qué la respuesta ${savedAnswer} es incorrecta y por qué ${correctOption?.letter} es la respuesta correcta. Usa ejemplos si es necesario.`;
        handleSendChat(prompt);
        setChatOpen(true);
      }
    }
  }, [isVerified, currentQuestionIndex, savedAnswer, currentQuestion, questions]);

  // set system prompt when chat opens or role changes, but avoid duplicates
  useEffect(() => {
    if (chatOpen && chatMessages.length === 0) {
      const systemPrompt =
        chatRole === 'genai'
          ? 'Eres un profesional de Gen AI Developer experto. Responde con claridad y detalle técnico. Explica conceptos de Gen AI para profesionales en desarrollo. Usa markdown para mejorar la legibilidad de tus respuestas.'
          : 'Eres un profesional de IA de AWS experto. Responde con claridad y detalla cómo aplicar servicios y soluciones de AWS para Gen AI. Usa markdown para mejorar la legibilidad de tus respuestas.';
      setChatMessages([{ role: 'system', content: systemPrompt }]);
    }
  }, [chatOpen]);

  const handleEndTest = () => {
    setShowConfirm(true);
  };

  const getQuestionStatus = (questionId: number) => {
    const answer = answers[questionId];
    if (!answer) return 'unanswered';
    if (answer === 'SKIPPED') return 'skipped';
    
    // If verified, show correct/incorrect
    if (verifiedQuestions.has(questionId)) {
      const question = questions.find(q => q.id === questionId);
      if (!question) return 'unanswered';
      const isCorrect = question.options.find(o => o.letter === answer)?.isCorrect;
      return isCorrect ? 'correct' : 'incorrect';
    }
    
    // If answered but not verified, show as "answered" (blue)
    return 'answered';
  };

  const getOptionStyle = (optionLetter: string) => {
    const option = currentQuestion.options.find(o => o.letter === optionLetter);
    const isCorrect = option?.isCorrect;
    const isSelected = savedAnswer === optionLetter;

    // If verified, show feedback colors
    if (isVerified) {
      if (isCorrect) {
        return 'border-success bg-success/10';
      }
      if (isSelected && !isCorrect) {
        return 'border-error bg-error/10';
      }
      return 'border-gray-200 opacity-60';
    }

    // If answered but not verified, show selected state
    if (isSelected) {
      return 'border-primary bg-primary/10 ring-2 ring-primary';
    }

    return 'border-gray-200 hover:border-primary/50';
  };

  const getIconStyle = (optionLetter: string) => {
    const option = currentQuestion.options.find(o => o.letter === optionLetter);
    const isCorrect = option?.isCorrect;
    const isSelected = savedAnswer === optionLetter;

    if (isVerified) {
      if (isCorrect) {
        return 'bg-success text-white';
      }
      if (isSelected && !isCorrect) {
        return 'bg-error text-white';
      }
      return 'bg-gray-100 text-text-secondary';
    }

    if (isSelected) {
      return 'bg-primary text-white';
    }

    return 'bg-gray-100 text-text-secondary';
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
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setChatOpen(prev => !prev)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              <MessageCircle size={18} />
              Asistente IA
            </button>
            <button
              onClick={handleEndTest}
              className="flex items-center gap-2 px-4 py-2 bg-error text-white rounded-lg font-medium hover:bg-error/90 transition-colors"
            >
              <Flag size={18} />
              Acabar prueba
            </button>
          </div>
        </div>
      </header>

      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-text-secondary">
              Pregunta {currentQuestionIndex + 1} de {questions.length}
            </span>
            <span className="text-text-secondary">
              Respondidas: {answeredCount}/{questions.length}
            </span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-success transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-3 flex gap-2 overflow-x-auto">
        {questions.map((q, idx) => {
          const status = getQuestionStatus(q.id);
          const isCurrent = idx === currentQuestionIndex;
          
          return (
            <button
              key={q.id}
              onClick={() => goToQuestion(idx)}
              className={clsx(
                'flex-shrink-0 w-10 h-10 rounded-lg text-sm font-medium transition-all',
                isCurrent && 'ring-2 ring-primary ring-offset-2',
                status === 'correct' && 'bg-success text-white',
                status === 'incorrect' && 'bg-error text-white',
                status === 'answered' && 'bg-primary text-white',
                status === 'skipped' && 'bg-yellow-500 text-white',
                status === 'unanswered' && !isCurrent && 'bg-gray-100 text-text-secondary hover:bg-gray-200'
              )}
              title={status === 'correct' ? 'Correcta' : status === 'incorrect' ? 'Incorrecta' : status === 'answered' ? 'Respondida' : status === 'skipped' ? 'Saltada' : 'Sin responder'}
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
            
            const isSelected = savedAnswer === option.letter;
            const isCorrect = option.isCorrect;
            
            return (
              <button
                key={option.letter}
                onClick={() => handleSelectOption(option.letter)}
                disabled={isVerified}
                className={clsx(
                  'w-full text-left p-4 rounded-xl border-2 transition-all',
                  getOptionStyle(option.letter),
                  !isVerified && 'cursor-pointer',
                  isVerified && 'cursor-default'
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={clsx(
                    'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm',
                    getIconStyle(option.letter)
                  )}>
                    {isVerified ? (
                      isCorrect ? <CheckCircle size={16} /> : (isSelected ? <XCircle size={16} /> : option.letter)
                    ) : (
                      isSelected ? <Check size={16} /> : option.letter
                    )}
                  </span>
                  <div className="flex-1">
                    <p className="text-text-primary">{option.text}</p>
                    
                    {isVerified && (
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

        <div className="flex flex-col gap-4">
          {!isVerified ? (
            <button
              onClick={handleVerify}
              disabled={!savedAnswer}
              className={clsx(
                'w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors',
                savedAnswer
                  ? 'bg-primary text-white hover:bg-primary-hover'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              )}
            >
              <CheckCircle size={20} />
              Verificar respuesta
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-success text-white rounded-lg font-medium hover:bg-success/90 transition-colors"
            >
              {isLastQuestion ? 'Ver resultados' : 'Siguiente pregunta'}
              <ArrowRight size={20} />
            </button>
          )}
          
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

            <button
              onClick={handleSkip}
              className="flex items-center gap-2 px-6 py-3 bg-gray-100 text-text-primary rounded-lg font-medium hover:bg-gray-200 transition-colors"
            >
              {!savedAnswer && 'Saltar pregunta'}
              {savedAnswer && !isVerified && 'Verificar primero'}
              {isVerified && (isLastQuestion ? 'Ver resultados' : 'Siguiente pregunta')}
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
              <h3 className="text-xl font-bold text-text-primary">¿Acabar prueba?</h3>
            </div>
            <p className="text-text-secondary mb-4">
              ¿Estás seguro de que quieres terminar la prueba?
              {answeredCount < questions.length && (
                <span className="block mt-2 text-yellow-600">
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
                onClick={handleConfirmEnd}
                className="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition-colors"
              >
                Terminar y ver resultados
              </button>
            </div>
          </div>
        </div>
      )}

      {/* chat sidebar component */}
      <ChatAssistant
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={chatMessages}
        onSend={handleSendChat}
        config={chatConfig}
        onConfigChange={setChatConfig}
        role={chatRole}
        setRole={setChatRole}
        isLoading={chatIsLoading}
        currentQuestionContext={{
          question: currentQuestion.question,
          options: currentQuestion.options.map(o => ({
            letter: o.letter,
            text: o.text,
            isCorrect: o.isCorrect,
          })),
          selectedAnswer: savedAnswer,
        }}
      />
    </div>
  );
}
