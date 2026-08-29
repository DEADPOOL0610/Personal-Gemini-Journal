import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Sparkles,
  Send,
  BrainCircuit,
  Compass,
  Target,
  FileText,
  Copy,
  Check,
  RotateCw,
  AlertCircle,
  Clock,
  Layers,
  ChevronDown,
  Trash2,
} from 'lucide-react';
import { JournalEntry, InteractionMessage, ReflectionMode, ReflectionPreset } from '../types';

interface ReflectionWorkspaceProps {
  userId: string;
  activeEntry: JournalEntry | null;
  messages: InteractionMessage[];
  onSendMessage: (content: string, mode: ReflectionMode, title: string, category: string) => Promise<void>;
  onSummarizeEntry: () => Promise<void>;
  onUpdateTitleAndCategory: (title: string, category: string) => Promise<void>;
  onViewSummary: () => void;
  onDeleteActiveEntry?: (entry: JournalEntry) => void;
  isGenerating: boolean;
  isSummarizing: boolean;
  error: string | null;
  onClearError: () => void;
  onRetryLastMessage?: () => void;
}

const PRESETS: ReflectionPreset[] = [
  {
    id: 'preset-daily',
    title: 'Daily Unpack & Mindful Review',
    category: 'Personal Reflection',
    mode: 'reflect',
    starterPrompt: "Here is what happened today, what challenged me, and how I'm feeling about it:\n\n",
    description: 'Decompress your day, examine emotions, and uncover personal clarity.',
  },
  {
    id: 'preset-brainstorm',
    title: 'Creative Project Ideation',
    category: 'Brainstorming',
    mode: 'brainstorm',
    starterPrompt: "I'm working on a new concept or project. Here are the core goals and obstacles I see:\n\n",
    description: 'Explore divergent angles, branch out possibilities, and find creative solutions.',
  },
  {
    id: 'preset-action',
    title: 'Turning Overwhelm into Action',
    category: 'Goal Setting',
    mode: 'actionable',
    starterPrompt: "I have a lot on my plate right now. Here are the main things competing for my attention:\n\n",
    description: 'Break down complex tasks into atomic next steps and clear priorities.',
  },
  {
    id: 'preset-problem',
    title: 'Difficult Decision Analysis',
    category: 'Problem Solving',
    mode: 'reflect',
    starterPrompt: "I'm facing a tough decision between multiple options. Here are the pros, cons, and uncertainties:\n\n",
    description: 'Weigh trade-offs, identify hidden assumptions, and clarify values.',
  },
];

const MODES: { mode: ReflectionMode; label: string; icon: any; description: string }[] = [
  {
    mode: 'reflect',
    label: 'Mindful Reflection',
    icon: Compass,
    description: 'Empathetic inquiry, perspective shifts & guiding questions',
  },
  {
    mode: 'brainstorm',
    label: 'Divergent Brainstorm',
    icon: BrainCircuit,
    description: 'Creative ideation trees, alternatives & novel frameworks',
  },
  {
    mode: 'actionable',
    label: 'Action Plan',
    icon: Target,
    description: 'Atomic priorities, next steps & blocker identification',
  },
];

const CATEGORIES = [
  'Personal Reflection',
  'Brainstorming',
  'Goal Setting',
  'Problem Solving',
  'Daily Gratitude',
  'Career & Work',
];

export const ReflectionWorkspace: React.FC<ReflectionWorkspaceProps> = ({
  activeEntry,
  messages,
  onSendMessage,
  onSummarizeEntry,
  onUpdateTitleAndCategory,
  onViewSummary,
  onDeleteActiveEntry,
  isGenerating,
  isSummarizing,
  error,
  onClearError,
  onRetryLastMessage,
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedMode, setSelectedMode] = useState<ReflectionMode>('reflect');
  const [title, setTitle] = useState(activeEntry?.title || '');
  const [category, setCategory] = useState(activeEntry?.category || 'Personal Reflection');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync title and category when activeEntry changes
  useEffect(() => {
    if (activeEntry) {
      setTitle(activeEntry.title);
      setCategory(activeEntry.category);
    } else {
      setTitle('');
      setCategory('Personal Reflection');
    }
  }, [activeEntry?.id]);

  // Auto scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isGenerating]);

  const handleTitleBlur = () => {
    if (activeEntry && (title !== activeEntry.title || category !== activeEntry.category)) {
      onUpdateTitleAndCategory(title, category);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
    if (!text || isGenerating) return;

    const currentTitle = title.trim() || text.slice(0, 40) + '...';
    if (!title.trim()) {
      setTitle(currentTitle);
    }

    setInputText('');
    await onSendMessage(text, selectedMode, currentTitle, category);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSelectPreset = (preset: ReflectionPreset) => {
    setTitle(preset.title);
    setCategory(preset.category);
    setSelectedMode(preset.mode);
    setInputText(preset.starterPrompt);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] bg-stone-50 overflow-hidden relative">
      {/* Top Workspace Header */}
      <div className="bg-white px-4 sm:px-6 py-3 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div className="flex-1 min-w-[240px] flex items-center gap-3">
          <input
            id="input-entry-title"
            type="text"
            placeholder="Name this journal reflection..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            className="text-base font-semibold text-stone-900 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-stone-800 focus:outline-none px-1 py-0.5 w-full max-w-md transition-colors"
          />

          <div className="relative inline-block">
            <select
              id="select-entry-category"
              value={category}
              onChange={(e) => {
                const newCat = e.target.value;
                setCategory(newCat);
                if (activeEntry) {
                  onUpdateTitleAndCategory(title, newCat);
                }
              }}
              className="text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 px-2.5 py-1.5 rounded-lg border border-stone-200 appearance-none pr-7 focus:outline-none cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-2">
          {/* Delete Active Entry */}
          {activeEntry && onDeleteActiveEntry && (
            <button
              id="btn-workspace-delete-entry"
              type="button"
              onClick={() => onDeleteActiveEntry(activeEntry)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-red-700 bg-white hover:bg-red-50/80 border border-stone-300 hover:border-red-300 rounded-lg transition-colors shadow-2xs"
              title="Delete this reflection"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}

          {/* View or Generate Summary Button */}
          {activeEntry?.summary ? (
            <button
              id="btn-view-summary"
              onClick={onViewSummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 rounded-lg transition-colors shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>View AI Summary</span>
            </button>
          ) : messages.length >= 2 ? (
            <button
              id="btn-generate-summary"
              onClick={onSummarizeEntry}
              disabled={isSummarizing || isGenerating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white hover:bg-stone-100 border border-stone-300 rounded-lg transition-colors shadow-2xs disabled:opacity-50"
            >
              {isSummarizing ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-stone-400 border-t-stone-800 rounded-full animate-spin" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5 text-stone-500" />
                  <span>Generate Summary</span>
                </>
              )}
            </button>
          ) : null}
        </div>
      </div>

      {/* Mode Selector Tabs */}
      <div className="bg-stone-100/70 border-b border-stone-200 px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar flex-shrink-0">
        <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider mr-1">
          AI Persona:
        </span>
        {MODES.map((m) => {
          const Icon = m.icon;
          const isSelected = selectedMode === m.mode;
          return (
            <button
              key={m.mode}
              id={`btn-mode-${m.mode}`}
              onClick={() => setSelectedMode(m.mode)}
              title={m.description}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-white text-stone-900 shadow-xs border border-stone-200/80'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-700' : 'text-stone-400'}`} />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error Banner if something fails */}
      {error && (
        <div className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-2.5 flex items-center justify-between text-xs text-red-700 flex-shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-3">
            {onRetryLastMessage && (
              <button
                id="btn-retry-message"
                onClick={onRetryLastMessage}
                className="font-medium underline hover:text-red-900"
              >
                Retry
              </button>
            )}
            <button onClick={onClearError} className="text-red-500 hover:text-red-800">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Conversation Feed or Empty Starter */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-8">
            <div className="text-center mb-8">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 mx-auto flex items-center justify-center mb-3 shadow-xs">
                <Sparkles className="w-6 h-6 text-amber-600" />
              </div>
              <h2 className="text-xl font-serif font-semibold text-stone-900">
                Begin your reflection
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 mt-1.5 max-w-md mx-auto">
                Write whatever is on your mind or choose a guided starter below to converse with Gemini 3.6 Flash.
              </p>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  id={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className="p-4 bg-white hover:bg-stone-50/80 border border-stone-200 hover:border-stone-300 rounded-xl cursor-pointer transition-all text-left shadow-2xs group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded bg-stone-100 text-stone-600">
                      {preset.category}
                    </span>
                    <span className="text-stone-400 group-hover:text-stone-900 text-xs transition-colors">
                      Use prompt →
                    </span>
                  </div>
                  <h3 className="font-semibold text-xs text-stone-900 mt-2">{preset.title}</h3>
                  <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">{preset.description}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  id={`msg-turn-${msg.id}`}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 mb-1 text-[11px] text-stone-400 px-1">
                    <span className="font-medium text-stone-600">
                      {isUser ? 'You' : 'Gemini AI'}
                    </span>
                    {msg.modelUsed && !isUser && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-stone-200 text-stone-700 font-mono">
                        {msg.modelUsed}
                      </span>
                    )}
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div
                    className={`relative group max-w-[90%] sm:max-w-[85%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-stone-900 text-stone-50 rounded-tr-xs shadow-2xs'
                        : 'bg-white text-stone-900 border border-stone-200/90 rounded-tl-xs shadow-2xs'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="prose prose-stone prose-sm max-w-none text-stone-900">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    )}

                    {/* Copy Button */}
                    <button
                      id={`btn-copy-${msg.id}`}
                      onClick={() => copyToClipboard(msg.content, msg.id)}
                      className={`absolute top-2 right-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
                        isUser
                          ? 'bg-stone-800 text-stone-300 hover:text-white'
                          : 'bg-stone-100 text-stone-500 hover:text-stone-900'
                      }`}
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Thinking / Streaming Indicator */}
            {isGenerating && (
              <div className="flex flex-col items-start max-w-3xl">
                <div className="flex items-center gap-2 mb-1 text-[11px] text-stone-400 px-1">
                  <span className="font-medium text-stone-600">Gemini AI</span>
                  <span>•</span>
                  <span>Reflecting...</span>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl rounded-tl-xs px-4 py-3 shadow-2xs flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse delay-150" />
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse delay-300" />
                  <span className="text-xs text-stone-500 ml-1">Composing mindful response...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Composer Bar */}
      <div className="bg-white border-t border-stone-200 p-3 sm:p-4 flex-shrink-0">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="relative bg-stone-50 border border-stone-300 focus-within:border-stone-800 rounded-2xl p-2 transition-colors">
            <textarea
              id="textarea-reflection-input"
              ref={textareaRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Write your thoughts or ask for guidance in ${
                MODES.find((m) => m.mode === selectedMode)?.label
              } mode...`}
              rows={3}
              className="w-full bg-transparent resize-none focus:outline-none text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 px-2 py-1 leading-relaxed"
            />

            <div className="flex items-center justify-between pt-2 px-1 border-t border-stone-200/60">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-stone-500 hidden sm:inline">
                  Press <kbd className="px-1 py-0.5 bg-stone-200 rounded text-[9px]">Enter</kbd> to reflect, <kbd className="px-1 py-0.5 bg-stone-200 rounded text-[9px]">Shift+Enter</kbd> for newline
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="btn-submit-reflection"
                  type="submit"
                  disabled={!inputText.trim() || isGenerating}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-stone-900 hover:bg-stone-800 active:scale-95 text-white text-xs font-medium rounded-xl transition-all shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isGenerating ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Reflecting...</span>
                    </>
                  ) : (
                    <>
                      <span>Send</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
