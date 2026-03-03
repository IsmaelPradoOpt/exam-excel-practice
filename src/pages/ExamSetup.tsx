import { useNavigate } from 'react-router-dom';
import { useExamStore } from '../store/examStore';
import { Clock, CheckCircle, FileText } from 'lucide-react';

export default function ExamSetup() {
  const navigate = useNavigate();
  const { questions, examTitle, setMode, timeLimit, setTimeLimit, startExam } = useExamStore();

  if (questions.length === 0) {
    navigate('/upload');
    return null;
  }

  const handleStartPractice = () => {
    setMode('practice');
    startExam();
    navigate('/practice');
  };

  const handleStartTest = () => {
    setMode('test');
    startExam();
    navigate('/test');
  };

  return (
    <div className="min-h-screen bg-light-bg">
      <header className="bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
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
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-text-primary mb-2">Configurar Examen</h2>
          <p className="text-text-secondary">{examTitle}</p>
          <p className="text-sm text-text-secondary mt-1">{questions.length} preguntas</p>
        </div>

        <div className="grid gap-6">
          <button
            onClick={handleStartPractice}
            className="bg-white rounded-xl shadow-md p-6 text-left hover:shadow-lg transition-all group border-2 border-transparent hover:border-primary"
          >
            <div className="flex items-start gap-4">
              <div className="bg-success/10 p-3 rounded-full">
                <CheckCircle size={28} className="text-success" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-text-primary mb-2">
                  Modo Práctica
                </h3>
                <p className="text-text-secondary mb-4">
                  Por cada pregunta recibe retroalimentación inmediata. Puede ver las explicaciones de todas las opciones.
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-success/10 text-success text-sm rounded-full">
                    Feedback inmediato
                  </span>
                  <span className="px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">
                    Ver explicaciones
                  </span>
                  <span className="px-3 py-1 bg-gray-100 text-text-secondary text-sm rounded-full">
                    Sin límite de tiempo
                  </span>
                </div>
              </div>
            </div>
          </button>

          <button
            onClick={handleStartTest}
            className="bg-white rounded-xl shadow-md p-6 text-left hover:shadow-lg transition-all group border-2 border-transparent hover:border-primary"
          >
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-full">
                <Clock size={28} className="text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-text-primary mb-2">
                  Modo Test
                </h3>
                <p className="text-text-secondary mb-4">
                  Simula un examen real. Sin retroalimentación parcial. Recibe los resultados al finalizar.
                </p>
                <div className="mb-4" onClick={(e) => e.stopPropagation()}>
                  <label className="text-sm text-text-secondary block mb-2">
                    Tiempo límite:
                  </label>
                  <select
                    value={timeLimit}
                    onChange={(e) => setTimeLimit(Number(e.target.value))}
                    className="border border-gray-300 rounded-lg px-4 py-2 text-text-primary bg-white hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value={60}>1 hora</option>
                    <option value={120}>2 horas</option>
                    <option value={180}>3 horas</option>
                    <option value={240}>4 horas</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-error/10 text-error text-sm rounded-full">
                    Sin feedback
                  </span>
                  <span className="px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">
                    Con temporizador
                  </span>
                  <span className="px-3 py-1 bg-gray-100 text-text-secondary text-sm rounded-full">
                    Resultados al final
                  </span>
                </div>
              </div>
            </div>
          </button>
        </div>
      </main>
    </div>
  );
}
