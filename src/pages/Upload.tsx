import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload as UploadIcon, FileSpreadsheet, CheckCircle, AlertCircle, FolderOpen, Trash2, Plus } from 'lucide-react';
import { useExamStore } from '../store/examStore';
import { parseExcelFile, getExamTitle } from '../utils/parser';
import type { Question } from '../types';
import { api } from '../services/api';

export default function Upload() {
  const navigate = useNavigate();
  const { setQuestions, savedExams, loadSavedExams, uploadExam, loadExamFromSaved } = useExamStore();
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setParsedQuestions] = useState<Question[]>([]);
  const [showSavedExams, setShowSavedExams] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSavedExams();
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      await processFile(files[0]);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      await processFile(files[0]);
    }
  };

  const processFile = async (file: File) => {
    const validExtensions = ['.xlsx', '.xls'];
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!validExtensions.includes(ext)) {
      setError('Por favor ingresa un archivo Excel válido (.xlsx o .xls)');
      return;
    }

    setError(null);
    setFile(file);
    setLoading(true);

    try {
      const parsed = await parseExcelFile(file);
      setParsedQuestions(parsed);
      await uploadExam(file);
    } catch (err) {
      setError('Error al procesar el archivo. Verifica el formato.');
      setFile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    if (questions.length > 0) {
      setQuestions(questions, getExamTitle(file?.name || 'Examen'));
      navigate('/setup');
    }
  };

  const handleSelectSavedExam = async (exam: { filename: string; name: string }) => {
    setLoading(true);
    try {
      await loadExamFromSaved(exam.filename, exam.name);
      navigate('/setup');
    } catch (err) {
      setError('Error al cargar el examen guardado');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSavedExam = async (e: React.MouseEvent, filename: string) => {
    e.stopPropagation();
    await api.deleteExam(filename);
    await loadSavedExams();
  };

  return (
    <div className="min-h-screen bg-light-bg">
      <header className="bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="text-xl font-bold text-primary flex items-center gap-2"
          >
            <UploadIcon size={24} />
            Exam Creator
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-text-primary">Seleccionar Examen</h2>
          <button
            onClick={() => setShowSavedExams(!showSavedExams)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover transition-colors"
          >
            <FolderOpen size={18} />
            Exámenes guardados ({savedExams.length})
          </button>
        </div>

        {showSavedExams && savedExams.length > 0 && (
          <div className="mb-8 bg-white rounded-xl shadow-sm p-6">
            <h3 className="font-semibold text-text-primary mb-4">Exámenes guardados</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {savedExams.map((exam) => (
                <div
                  key={exam.filename}
                  onClick={() => handleSelectSavedExam(exam)}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="text-success" size={20} />
                    <span className="text-text-primary">{exam.name}</span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteSavedExam(e, exam.filename)}
                    className="p-2 text-text-secondary hover:text-error transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <h3 className="text-xl font-bold text-text-primary mb-4">Subir nuevo archivo</h3>

        <div
          className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
            dragActive ? 'border-primary bg-primary/5' : 'border-gray-300'
          } ${file ? 'border-success bg-success/5' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleChange}
            className="hidden"
          />
          
          {loading ? (
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mb-4"></div>
              <p className="text-text-secondary">Procesando archivo...</p>
            </div>
          ) : file ? (
            <div className="flex flex-col items-center">
              <FileSpreadsheet className="text-success mb-4 w-12 h-12" />
              <p className="font-medium text-text-primary">{file.name}</p>
              <p className="text-sm text-text-secondary mt-1">
                {questions.length} preguntas encontradas
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <UploadIcon className="text-text-secondary mb-4 w-12 h-12" />
              <p className="text-lg text-text-primary mb-2">
                Arrastra y suelta tu archivo aquí
              </p>
              <p className="text-text-secondary">o haz clic para seleccionar</p>
              <p className="text-sm text-text-secondary mt-4">
                Formatos aceptados: .xlsx, .xls
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 p-4 bg-error/10 border border-error/20 rounded-lg flex items-center gap-3 text-error">
            <AlertCircle size={20} />
            <p>{error}</p>
          </div>
        )}

        {questions.length > 0 && (
          <div className="mt-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                <CheckCircle size={20} className="text-success" />
                Vista previa de preguntas
              </h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {questions.slice(0, 5).map((q) => (
                  <div key={q.id} className="p-3 bg-gray-50 rounded-lg">
                    <p className="font-medium text-text-primary text-sm">
                      {q.id}. {q.question.substring(0, 80)}...
                    </p>
                    <p className="text-xs text-text-secondary mt-1">
                      {q.options.length} opciones
                    </p>
                  </div>
                ))}
                {questions.length > 5 && (
                  <p className="text-sm text-text-secondary text-center py-2">
                    ...y {questions.length - 5} preguntas más
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={handleContinue}
              className="w-full mt-6 bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-hover transition-colors"
            >
              Continuar a configurar el examen
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
