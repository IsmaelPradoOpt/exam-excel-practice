import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type ExamHistory } from '../services/api';
import { 
  FileText, 
  ArrowLeft, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Trash2, 
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Loader2
} from 'lucide-react';
import clsx from 'clsx';

export default function History() {
  const navigate = useNavigate();
  
  const [history, setHistory] = useState<ExamHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === history.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(history.map(h => h.id)));
    }
  };

  const handleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleDelete = async (id: string) => {
    await api.deleteHistory(id);
    await loadHistory();
    setShowDeleteConfirm(null);
    setExpandedId(null);
  };

  const handleDeleteSelected = async () => {
    for (const id of selectedIds) {
      await api.deleteHistory(id);
    }
    setSelectedIds(new Set());
    await loadHistory();
  };

  const handleClearAll = async () => {
    await api.clearHistory();
    setShowClearConfirm(false);
    setSelectedIds(new Set());
    setHistory([]);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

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
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-text-secondary hover:text-primary transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Volver</span>
          </button>
        </div>
      </header>
      
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Historial de exámenes</h1>
          
          {history.length > 0 && (
            <div className="flex gap-2">
              {selectedIds.size > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  className="flex items-center gap-2 px-4 py-2 bg-error/10 text-error rounded-lg hover:bg-error/20 transition-colors"
                >
                  <Trash2 size={18} />
                  Eliminar ({selectedIds.size})
                </button>
              )}
              <button
                onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-text-secondary rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Trash2 size={18} />
                Vaciar todo
              </button>
            </div>
          )}
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : history.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <p className="text-text-secondary mb-4">No hay exámenes completados aún</p>
            <button
              onClick={() => navigate('/upload')}
              className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover"
            >
              Tomar un examen
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-3">
              <input
                type="checkbox"
                checked={selectedIds.size === history.length}
                onChange={handleSelectAll}
                className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span className="text-text-secondary">
                Seleccionar todos ({history.length} exámenes)
              </span>
            </div>

            {history.map((result) => (
              <div key={result.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div 
                  className="p-4 flex items-center gap-4 cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleExpand(result.id)}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(result.id)}
                    onChange={(e) => {
                      e.stopPropagation();
                      handleSelect(result.id);
                    }}
                    className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                    onClick={(e) => e.stopPropagation()}
                  />
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-text-primary">{result.examTitle}</h3>
                      {result.passed && (
                        <span className="px-2 py-1 bg-success/10 text-success text-xs font-medium rounded-full">
                          Aprobado
                        </span>
                      )}
                      {!result.passed && (
                        <span className="px-2 py-1 bg-gray-100 text-text-secondary text-xs font-medium rounded-full">
                          Reprobado
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-text-secondary">
                      <span>{result.dateString}</span>
                      <span>{result.timeString}</span>
                      <span className={clsx(
                        result.mode === 'practice' ? 'text-primary' : 'text-yellow-600'
                      )}>
                        {result.mode === 'practice' ? 'Modo Práctica' : 'Modo Test'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className={clsx(
                      'px-4 py-2 rounded-lg font-bold text-lg',
                      result.passed ? 'bg-success/10 text-success' : 'bg-gray-100 text-text-secondary'
                    )}>
                      {result.score}%
                    </div>
                    
                    <div className="flex items-center gap-2 text-text-secondary">
                      <CheckCircle size={16} className="text-success" />
                      <span>{result.questions.filter((q: any) => q.isCorrect).length}</span>
                      <XCircle size={16} className="text-error ml-2" />
                      <span>{result.questions.filter((q: any) => !q.isCorrect).length}</span>
                    </div>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDeleteConfirm(result.id);
                      }}
                      className="p-2 text-text-secondary hover:text-error transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                    
                    {expandedId === result.id ? (
                      <ChevronUp size={20} className="text-text-secondary" />
                    ) : (
                      <ChevronDown size={20} className="text-text-secondary" />
                    )}
                  </div>
                </div>
                
                {expandedId === result.id && (
                  <div className="border-t bg-gray-50 p-4 space-y-4">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="bg-white p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-success">{result.questions.filter((q: any) => q.isCorrect).length}</p>
                        <p className="text-text-secondary">Correctas</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-error">{result.questions.filter((q: any) => !q.isCorrect).length}</p>
                        <p className="text-text-secondary">Incorrectas</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-text-primary flex items-center justify-center gap-1">
                          <Clock size={16} />
                          {Math.floor(result.totalTime / 60)}:{(result.totalTime % 60).toString().padStart(2, '0')}
                        </p>
                        <p className="text-text-secondary">Tiempo</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="font-medium text-text-primary">Detalle de preguntas:</h4>
                      {result.examQuestions?.map((q: any) => {
                        const questionResult = result.questions.find((qr: any) => qr.questionId === q.id);
                        const selectedOption = questionResult?.selectedOption;
                        const isCorrect = questionResult?.isCorrect;
                        
                        return (
                          <div key={q.id} className="bg-white rounded-lg p-4">
                            <div className="flex items-start gap-3">
                              <span className={clsx(
                                'flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium',
                                isCorrect ? 'bg-success text-white' : 'bg-error text-white'
                              )}>
                                {isCorrect ? <CheckCircle size={14} /> : <XCircle size={14} />}
                              </span>
                              <div className="flex-1">
                                <p className="text-sm text-text-secondary mb-2">Pregunta {q.id}</p>
                                <p className="text-text-primary mb-3">{q.question.substring(0, 150)}...</p>
                                
                                <div className="space-y-2">
                                  {q.options.map((opt: any) => {
                                    const isSelected = selectedOption === opt.letter;
                                    const isCorrectOpt = opt.isCorrect;
                                    
                                    return (
                                      <div 
                                        key={opt.letter}
                                        className={clsx(
                                          'p-2 rounded text-sm',
                                          isCorrectOpt && 'bg-success/10 text-success',
                                          isSelected && !isCorrectOpt && 'bg-error/10 text-error',
                                          !isSelected && !isCorrectOpt && 'bg-gray-50 text-text-secondary'
                                        )}
                                      >
                                        <span className="font-medium">{opt.letter}.</span> {opt.text.substring(0, 80)}...
                                        {isCorrectOpt && <span className="ml-2">(Correcta)</span>}
                                        {isSelected && !isCorrectOpt && <span className="ml-2">(Tu respuesta)</span>}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle size={24} className="text-error" />
              <h3 className="text-xl font-bold text-text-primary">¿Eliminar examen?</h3>
            </div>
            <p className="text-text-secondary mb-4">
              ¿Estás seguro de que quieres eliminar este resultado del historial?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 bg-gray-100 text-text-primary rounded-lg hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle size={24} className="text-error" />
              <h3 className="text-xl font-bold text-text-primary">¿Vaciar historial?</h3>
            </div>
            <p className="text-text-secondary mb-4">
              ¿Estás seguro de que quieres eliminar todos los resultados del historial? Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 bg-gray-100 text-text-primary rounded-lg hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={handleClearAll}
                className="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90"
              >
                Vaciar todo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
