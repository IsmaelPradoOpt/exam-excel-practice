import React from 'react';
import { X, MessageCircle, Send, Loader, GripVertical } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { linkify } from '../utils/linkify';
import clsx from 'clsx';

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type ChatConfig = {
  model: string;
  temperature: number;
  top_p: number;
  reasoning_effort: 'none' | 'low' | 'medium' | 'high';
};

interface ChatAssistantProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSend: (content: string) => void;
  config: ChatConfig;
  onConfigChange: (config: ChatConfig) => void;
  role: 'genai' | 'aws';
  setRole: (r: 'genai' | 'aws') => void;
  isLoading?: boolean;
  currentQuestionContext?: {
    question: string;
    options: Array<{ letter: string; text: string; isCorrect: boolean }>;
    selectedAnswer: string | null;
  };
}

export default function ChatAssistant({
  open,
  onClose,
  messages,
  onSend,
  config,
  onConfigChange,
  role,
  setRole,
  isLoading = false,
  currentQuestionContext,
}: ChatAssistantProps) {
  const [input, setInput] = React.useState('');
  const [showConfig, setShowConfig] = React.useState(false);
  const [sidebarWidth, setSidebarWidth] = React.useState(384);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const resizeRef = React.useRef<HTMLDivElement>(null);

  const MIN_WIDTH = 320;
  const MAX_WIDTH = 600;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const diff = moveEvent.clientX - startX;
      const newWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, startWidth + diff));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter' && input.trim() && !isLoading) {
      onSend(input);
      setInput('');
    }
  };

  const handleSendClick = () => {
    if (input.trim() && !isLoading) {
      onSend(input);
      setInput('');
    }
  };

  const roleLabel = role === 'genai' ? '🧠 Gen AI Developer' : '☁️ AWS IA Specialist';

  if (!open) return null;

  const displayMessages = messages.filter(m => m.role !== 'system');

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30 transition-all" onClick={onClose} />

      <div
        className="bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-slate-100 shadow-2xl flex flex-col overflow-hidden relative"
        style={{ width: `${sidebarWidth}px` }}
      >
        <div className="bg-gradient-to-r from-blue-600/20 to-cyan-600/20 border-b border-slate-700/50 px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
                <MessageCircle size={20} className="text-blue-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-200">Asistente IA</h3>
                <p className="text-xs text-slate-400">{roleLabel}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors text-slate-400 hover:text-slate-200"
              title="Cerrar"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex gap-2">
            {['genai', 'aws'].map((r) => (
              <button
                key={r}
                onClick={() => setRole(r as 'genai' | 'aws')}
                className={clsx(
                  'flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all',
                  role === r
                    ? 'bg-blue-500/30 border border-blue-400/50 text-blue-200'
                    : 'bg-slate-700/30 border border-slate-600/30 text-slate-400 hover:border-slate-500/50'
                )}
              >
                {r === 'genai' ? '🧠 Gen AI' : '☁️ AWS'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {displayMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="p-3 rounded-full bg-slate-700/30 mb-3">
                <MessageCircle size={32} className="text-slate-500" />
              </div>
              <p className="text-slate-400 text-sm">Comienza a hacer preguntas sobre los conceptos de Gen AI</p>
              {currentQuestionContext && (
                <p className="text-xs text-slate-500 mt-2">Tengo contexto de tu pregunta actual</p>
              )}
            </div>
          )}

          {displayMessages.map((msg, idx) => (
            <div
              key={idx}
              className={clsx(
                'animate-in fade-in slide-in-from-bottom-2 duration-300',
                msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'
              )}
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <div
                className={clsx(
                  'max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed break-words',
                  msg.role === 'user'
                    ? 'bg-blue-600/40 text-slate-100 border border-blue-500/30 rounded-br-none'
                    : 'bg-slate-700/40 text-slate-100 border border-slate-600/30 rounded-bl-none'
                )}
              >
                <ReactMarkdown
                  components={{
                    p: ({ ...props }: any) => <p className="m-0 mb-2" {...props} />,
                    strong: ({ ...props }: any) => <strong className="text-blue-300" {...props} />,
                    code: ({ ...props }: any) => (
                      <code className="bg-slate-800 text-amber-300 px-2 py-1 rounded" {...props} />
                    ),
                    pre: ({ ...props }: any) => (
                      <pre className="bg-slate-800 border border-slate-700 overflow-x-auto" {...props} />
                    ),
                    a: ({ ...props }: any) => (
                      <a
                        className="text-blue-400 hover:text-blue-300 underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        {...props}
                      />
                    ),
                  }}
                >
                  {linkify(msg.content)}
                </ReactMarkdown>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2">
              <div className="bg-slate-700/40 border border-slate-600/30 rounded-xl rounded-bl-none px-4 py-3 flex items-center gap-2">
                <Loader size={16} className="animate-spin text-blue-400" />
                <span className="text-sm text-slate-400">Pensando...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="border-t border-slate-700/50 bg-slate-900/50 p-4">
          <div className="flex gap-2 mb-4">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              className="flex-1 bg-slate-800/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 disabled:opacity-50 transition-all"
              placeholder="Escribe tu pregunta..."
            />
            <button
              onClick={handleSendClick}
              disabled={isLoading || !input.trim()}
              className="px-4 py-2.5 bg-blue-600/40 hover:bg-blue-600/60 border border-blue-500/30 rounded-lg text-slate-100 font-medium transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading ? <Loader size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </div>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className="w-full text-xs text-slate-400 hover:text-slate-300 transition-colors py-1"
          >
            {showConfig ? '↑ Ocultar' : '↓ Configuración'}
          </button>

          {showConfig && (
            <div className="mt-3 pt-3 border-t border-slate-700/30 space-y-3 animate-in fade-in slide-in-from-top-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">Temperatura</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={config.temperature}
                      onChange={(e) => onConfigChange({ ...config, temperature: Number(e.target.value) })}
                      className="flex-1 h-1.5 rounded cursor-pointer"
                    />
                    <span className="text-xs text-slate-400 w-6 text-right">{config.temperature.toFixed(1)}</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">Top-p</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={config.top_p}
                      onChange={(e) => onConfigChange({ ...config, top_p: Number(e.target.value) })}
                      className="flex-1 h-1.5 rounded cursor-pointer"
                    />
                    <span className="text-xs text-slate-400 w-6 text-right">{config.top_p.toFixed(1)}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1.5 font-medium">Razonamiento</label>
                <select
                  value={config.reasoning_effort}
                  onChange={(e) => onConfigChange({ ...config, reasoning_effort: e.target.value as any })}
                  className="w-full bg-slate-800/50 border border-slate-700/50 rounded px-2.5 py-1.5 text-slate-100 text-xs focus:outline-none focus:border-blue-500/50"
                >
                  <option value="none">ninguno</option>
                  <option value="low">bajo</option>
                  <option value="medium">medio</option>
                  <option value="high">alto</option>
                </select>
              </div>
            </div>
          )}
        </div>

        <div
          ref={resizeRef}
          onMouseDown={handleMouseDown}
          className="absolute left-0 top-0 bottom-0 w-1 hover:w-1.5 hover:bg-blue-500/40 cursor-col-resize transition-all group"
          title="Arrastra para redimensionar"
        >
          <div className="hidden group-hover:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center justify-center w-6 h-12 bg-blue-600/30 rounded border border-blue-500/30">
            <GripVertical size={12} className="text-blue-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
