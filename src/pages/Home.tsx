import { useNavigate } from 'react-router-dom';
import { FileUp, History, BookOpen } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-light-bg">
      <header className="bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-primary flex items-center gap-2">
            <BookOpen size={24} />
            EXAMENES DE PRACTICA - by Ismael Prado :D
          </h1>
          <button
            onClick={() => navigate('/history')}
            className="flex items-center gap-2 text-text-secondary hover:text-primary transition-colors"
          >
            <History size={20} />
            <span>Historial</span>
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-text-primary mb-4">
            Crea exámenes desde Excel
          </h2>
          <p className="text-lg text-text-secondary">
            Importa tu archivo Excel con preguntas y respuestas, y crea exámenes interactivos automáticamente
          </p>
        </div>

        <div className="grid gap-6">
          <button
            onClick={() => navigate('/upload')}
            className="bg-white rounded-xl shadow-md p-8 flex items-center gap-6 hover:shadow-lg transition-all group"
          >
            <div className="bg-primary/10 p-4 rounded-full group-hover:bg-primary/20 transition-colors">
              <FileUp size={40} className="text-primary" />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-semibold text-text-primary mb-1">
                Subir archivo Excel
              </h3>
              <p className="text-text-secondary">
                Importa un archivo .xlsx con tu banco de preguntas
              </p>
            </div>
          </button>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-semibold text-text-primary mb-4">
              Formato esperado del archivo
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-3 py-2 text-left font-medium text-text-secondary">ID</th>
                    <th className="px-3 py-2 text-left font-medium text-text-secondary">Pregunta</th>
                    <th className="px-3 py-2 text-left font-medium text-text-secondary">A.Respuesta</th>
                    <th className="px-3 py-2 text-left font-medium text-text-secondary">A.Explicación</th>
                    <th className="px-3 py-2 text-left font-medium text-text-secondary">B.Respuesta</th>
                    <th className="px-3 py-2 text-left font-medium text-text-secondary">...</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-3 py-2">1</td>
                    <td className="px-3 py-2">¿Qué es AWS?</td>
                    <td className="px-3 py-2">Es un servicio...</td>
                    <td className="px-3 py-2 text-success">Correct. Es la respuesta...</td>
                    <td className="px-3 py-2">Es un lenguaje...</td>
                    <td className="px-3 py-2 text-error">Incorrect...</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm text-text-secondary">
              * La respuesta correcta se identifica porque su explicación contiene "Correct"
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
