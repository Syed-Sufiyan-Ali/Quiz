import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  Play,
  ArrowLeft,
  AlertCircle,
  User,
  Hash,
  Mail,
  Sparkles,
  Bookmark,
  CheckCircle2,
  Copy,
  Check,
} from 'lucide-react';
import { QuizQuestion } from '../data/quizQuestions';
import { StudentIdentity } from './LobbyView';
import {
  EMAIL_PATTERN,
  saveCustomQuiz,
  SavedQuizRecord,
} from '../firebase';
import { SupraDriftLoader } from './SupraDriftLoader';
import { quizAudio } from '../utils/sound';
import { fetchFirewallTicket } from '../utils/firewall';

export type CustomTone = 'Conceptual' | 'Critical Thinking' | 'Theory';
export type CustomDifficulty = 'Easy' | 'Medium' | 'Hard';
export type CustomCount = 5 | 10 | 20 | 40 | 50;

interface UploadedItem {
  id: string;
  file: File;
  previewUrl?: string;
}

interface GeneratedDraft {
  subjectTitle: string;
  quizTitle: string;
  tone: CustomTone;
  difficulty: CustomDifficulty;
  questions: QuizQuestion[];
  savedRecord: SavedQuizRecord | null;
}

interface CustomQuizBuilderProps {
  student: StudentIdentity;
  onChangeStudent: (next: StudentIdentity) => void;
  onLaunchCustomQuiz: (meta: {
    subjectTitle: string;
    tone: CustomTone;
    difficulty: CustomDifficulty;
    questions: QuizQuestion[];
    alreadySavedId?: string;
  }) => void;
  onSaveQuizToLibrary: (record: SavedQuizRecord) => void;
  onOpenSavedQuizzes: () => void;
  onBackToLobby: () => void;
}

const TONES: { value: CustomTone; desc: string }[] = [
  { value: 'Conceptual', desc: 'How ideas connect and operate' },
  { value: 'Critical Thinking', desc: 'Edge cases, trade-offs & analysis' },
  { value: 'Theory', desc: 'Principles, definitions & rules' },
];

const DIFFICULTIES: CustomDifficulty[] = ['Easy', 'Medium', 'Hard'];
const QUESTION_COUNTS: CustomCount[] = [5, 10, 20, 40, 50];

export const CustomQuizBuilder: React.FC<CustomQuizBuilderProps> = ({
  student,
  onChangeStudent,
  onLaunchCustomQuiz,
  onSaveQuizToLibrary,
  onOpenSavedQuizzes,
  onBackToLobby,
}) => {
  const [uploads, setUploads] = useState<UploadedItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [subject, setSubject] = useState('');
  const [saveTitle, setSaveTitle] = useState('');
  const [autoSaveOnGenerate, setAutoSaveOnGenerate] = useState(true);
  const [tone, setTone] = useState<CustomTone>('Conceptual');
  const [difficulty, setDifficulty] = useState<CustomDifficulty>('Medium');
  const [count, setCount] = useState<CustomCount>(10);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [copiedSavedId, setCopiedSavedId] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState<GeneratedDraft | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      uploads.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [uploads]);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const addFiles = (incoming: FileList | File[]) => {
    setError(null);
    const list = Array.from(incoming);
    const validNext: UploadedItem[] = [];

    for (const file of list) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const validType =
        file.type === 'application/pdf' ||
        file.type === 'image/png' ||
        file.type === 'image/jpeg' ||
        file.type === 'image/jpg' ||
        ['pdf', 'png', 'jpg', 'jpeg'].includes(ext);

      if (!validType) {
        setError(`"${file.name}" is not supported. Upload PDF, PNG, or JPG files only.`);
        continue;
      }
      if (file.size > 15 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 15 MB per-file limit.`);
        continue;
      }

      const isImage =
        file.type.startsWith('image/') || ['png', 'jpg', 'jpeg'].includes(ext);
      validNext.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: isImage ? URL.createObjectURL(file) : undefined,
      });
    }

    if (validNext.length > 0) {
      setUploads((prev) => {
        const combined = [...prev, ...validNext].slice(0, 5);
        if (prev.length + validNext.length > 5) {
          setError('Maximum 5 files can be attached per quiz generation.');
        }
        return combined;
      });
    }
  };

  const removeFile = (id: string) => {
    setUploads((prev) => {
      const target = prev.find((u) => u.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((u) => u.id !== id);
    });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  const persistQuizDraft = async (draft: GeneratedDraft): Promise<SavedQuizRecord> => {
    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const record = await saveCustomQuiz({
        title: draft.quizTitle || draft.subjectTitle,
        subject: draft.subjectTitle,
        tone: draft.tone,
        difficulty: draft.difficulty,
        questions: draft.questions,
        creatorName: student.studentName.trim() || 'Quizera Student',
      });
      onSaveQuizToLibrary(record);
      setGeneratedDraft((prev) =>
        prev ? { ...prev, savedRecord: record } : prev
      );
      setSaveFeedback(`Saved "${record.title}" to Saved Quizzes (ID: ${record.id}).`);
      return record;
    } finally {
      setIsSaving(false);
    }
  };

  const runGeneration = async (launchImmediately: boolean) => {
    setError(null);
    setSaveFeedback(null);

    const cleanName = student.studentName.trim();
    const cleanRoll = student.rollNo.trim();
    const cleanEmail = student.email.trim().toLowerCase();
    if (cleanName.length < 2) {
      setError('Please enter your Username / Student Name before generating.');
      return;
    }
    if (cleanRoll.length < 2 || !/^[a-zA-Z0-9_\-/. ]+$/.test(cleanRoll)) {
      setError(
        'Please enter a valid Roll No (letters, numbers, spaces, -, /, or .).'
      );
      return;
    }
    if (cleanEmail.length < 5 || !EMAIL_PATTERN.test(cleanEmail)) {
      setError('Please enter a valid email address for certificate delivery.');
      return;
    }
    if (uploads.length === 0) {
      setError('Please drag and drop or browse at least one PDF, PNG, or JPG file.');
      return;
    }

    quizAudio.playEngineRev();
    setIsGenerating(true);
    try {
      const formData = new FormData();
      uploads.forEach((item) => formData.append('files', item.file));
      formData.append('subject', subject.trim());
      formData.append('tone', tone);
      formData.append('difficulty', difficulty);
      formData.append('count', String(count));

      const ticket = await fetchFirewallTicket('quiz-generate');
      const headers: Record<string, string> = {};
      if (ticket) {
        headers['X-Quizera-Firewall'] = ticket;
      }

      const response = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (response.status === 413) {
        throw new Error(
          'Uploaded files exceed the 4.5 MB Vercel request limit. Please upload smaller or fewer PDF/image files.'
        );
      }

      const rawText = await response.text();
      let data: {
        error?: string;
        subjectTitle?: string;
        tone?: CustomTone;
        difficulty?: CustomDifficulty;
        questions?: QuizQuestion[];
      } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          response.ok
            ? 'Received an unexpected response while generating your quiz.'
            : `Quiz generation failed (${response.status}). Please try again with smaller files.`
        );
      }

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to generate custom quiz.');
      }

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('No questions were returned from your uploaded files.');
      }

      const resolvedSubject = data.subjectTitle || subject.trim() || 'Custom Study Quiz';
      const resolvedTitle =
        saveTitle.trim() || `${resolvedSubject} (${difficulty})`;

      const draft: GeneratedDraft = {
        subjectTitle: resolvedSubject,
        quizTitle: resolvedTitle,
        tone: data.tone || tone,
        difficulty: data.difficulty || difficulty,
        questions: data.questions,
        savedRecord: null,
      };

      const shouldSave = !launchImmediately || autoSaveOnGenerate;
      let savedRecord: SavedQuizRecord | null = null;
      if (shouldSave) {
        try {
          savedRecord = await persistQuizDraft(draft);
          draft.savedRecord = savedRecord;
        } catch (saveErr) {
          setError(
            saveErr instanceof Error
              ? `Quiz generated, but saving failed: ${saveErr.message}`
              : 'Quiz generated, but could not save to cloud library.'
          );
        }
      }

      setGeneratedDraft(draft);

      if (launchImmediately) {
        onLaunchCustomQuiz({
          subjectTitle: draft.subjectTitle,
          tone: draft.tone,
          difficulty: draft.difficulty,
          questions: draft.questions,
          alreadySavedId: savedRecord?.id,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate quiz from uploaded files.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateAndStart = (e: React.FormEvent) => {
    e.preventDefault();
    void runGeneration(true);
  };

  const handleManualSaveDraft = async () => {
    if (!generatedDraft) return;
    setError(null);
    try {
      await persistQuizDraft(generatedDraft);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save quiz right now.'
      );
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-pop-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-sm font-medium text-slate-500">
            PDF · PNG · JPG Multimodal Generator · Generate, Save &amp; Play Up to 50 MCQs
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Make Your Own Quiz
          </h1>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenSavedQuizzes}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-racing-700 bg-racing-50 border border-racing-200 rounded-lg hover:bg-racing-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-4 h-4" />
            <span>Saved Quizzes</span>
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Quiz Setup</span>
          </button>
        </div>
      </div>

      {isGenerating && (
        <SupraDriftLoader
          variant="panel"
          title={`Generating ${count} ${difficulty} Questions`}
          subtitle={`Spooling through ${uploads.length} attached file${uploads.length > 1 ? 's' : ''} (${tone} mode)`}
        />
      )}

      {/* Generated & Saved Quiz Staging Panel */}
      {generatedDraft && !isGenerating && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm animate-pop-in">
          <div className="supra-trd-stripe h-1.5 w-full" aria-hidden="true" />
          <div className="p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {generatedDraft.savedRecord
                      ? 'Quiz Generated & Saved to Your Library'
                      : 'Quiz Generated & Ready'}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {generatedDraft.quizTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  {generatedDraft.questions.length} MCQs · {generatedDraft.tone} ·{' '}
                  {generatedDraft.difficulty}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!generatedDraft.savedRecord ? (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleManualSaveDraft()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-xl hover:bg-slate-200 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Bookmark className="w-4 h-4 text-racing-600" />
                    <span>{isSaving ? 'Saving...' : 'Save Quiz'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!generatedDraft.savedRecord) return;
                      void navigator.clipboard.writeText(generatedDraft.savedRecord.id);
                      setCopiedSavedId(true);
                      window.setTimeout(() => setCopiedSavedId(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-mono font-semibold text-boost-600 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedSavedId ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied ID</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>ID: {generatedDraft.savedRecord.id}</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onLaunchCustomQuiz({
                      subjectTitle: generatedDraft.subjectTitle,
                      tone: generatedDraft.tone,
                      difficulty: generatedDraft.difficulty,
                      questions: generatedDraft.questions,
                      alreadySavedId: generatedDraft.savedRecord?.id,
                    })
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Quiz Now</span>
                </button>
              </div>
            </div>

            {saveFeedback && (
              <p className="text-xs text-emerald-700 font-medium">{saveFeedback}</p>
            )}
          </div>
        </section>
      )}

      <form
        onSubmit={handleGenerateAndStart}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Drag & Drop Upload Zone */}
        <section className="lg:col-span-7 space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label="Upload PDF, PNG, or JPG study materials"
            className={`relative rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all duration-200 cursor-pointer ${
              isDragging
                ? 'border-racing-600 bg-racing-50/70 scale-[1.01]'
                : 'border-slate-300 bg-white hover:border-racing-400 hover:bg-slate-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div className="flex flex-col items-center space-y-4">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${
                  isDragging
                    ? 'bg-racing-600 text-white'
                    : 'bg-racing-50 text-racing-600 animate-float-slow'
                }`}
              >
                <UploadCloud className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <p className="font-display text-lg font-bold text-slate-900">
                  {isDragging
                    ? 'Drop your files here to attach'
                    : 'Drag & drop PDFs, PNG, or JPG slides here'}
                </p>
                <p className="text-sm text-slate-500">
                  Or click to browse from your device · Up to 5 files (15 MB max each)
                </p>
              </div>

              <span className="inline-flex items-center px-4 py-2 text-xs font-semibold text-racing-700 bg-racing-50 border border-racing-200 rounded-lg">
                Browse Study Files
              </span>
            </div>
          </div>

          {/* Attached File Cards */}
          <AnimatePresence>
            {uploads.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Attached Materials ({uploads.length}/5)</span>
                  <button
                    type="button"
                    onClick={() => {
                      uploads.forEach((u) => {
                        if (u.previewUrl) URL.revokeObjectURL(u.previewUrl);
                      });
                      setUploads([]);
                    }}
                    className="text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>

                <div className="space-y-2.5">
                  {uploads.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.18 }}
                      className="flex items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.previewUrl ? (
                          <img
                            src={item.previewUrl}
                            alt={item.file.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-racing-50 border border-racing-200 flex items-center justify-center text-racing-700 shrink-0">
                            {item.file.type === 'application/pdf' ? (
                              <FileText className="w-5 h-5" />
                            ) : (
                              <ImageIcon className="w-5 h-5" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {item.file.name}
                          </p>
                          <p className="text-xs font-mono text-slate-500 tabular-nums">
                            {formatBytes(item.file.size)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
                        aria-label={`Remove ${item.file.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Right: Quiz Controls, Save Options & Student Identity */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="supra-trd-stripe h-1.5 w-full" aria-hidden="true" />
          <div className="p-6 space-y-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="custom-subject"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Subject / Topic
                  </label>
                  <input
                    id="custom-subject"
                    type="text"
                    maxLength={60}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Organic Chemistry"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-save-title"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Save Quiz Title (Optional)
                  </label>
                  <input
                    id="custom-save-title"
                    type="text"
                    maxLength={80}
                    value={saveTitle}
                    onChange={(e) => setSaveTitle(e.target.value)}
                    placeholder="e.g. Midterm Review Pack"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="custom-student-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Username / Name <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="custom-student-name"
                      type="text"
                      required
                      maxLength={60}
                      value={student.studentName}
                      onChange={(e) =>
                        onChangeStudent({ ...student, studentName: e.target.value })
                      }
                      placeholder="Ali Raza"
                      className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="custom-student-roll"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Roll No <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="custom-student-roll"
                      type="text"
                      required
                      maxLength={32}
                      value={student.rollNo}
                      onChange={(e) =>
                        onChangeStudent({ ...student, rollNo: e.target.value })
                      }
                      placeholder="BSCS-045"
                      className="w-full pl-8 pr-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-student-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email (For Certificate) <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="custom-student-email"
                    type="email"
                    required
                    maxLength={120}
                    value={student.email}
                    onChange={(e) =>
                      onChangeStudent({ ...student, email: e.target.value })
                    }
                    placeholder="ali@university.edu"
                    className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Tone Selection */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700">
                Question Tone
              </span>
              <div className="grid grid-cols-1 gap-2">
                {TONES.map((t) => {
                  const active = tone === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setTone(t.value)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-racing-50 border-racing-500 text-racing-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{t.value}</span>
                        <span className="text-xs text-slate-500">{t.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Selection */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700">
                Difficulty Level
              </span>
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                {DIFFICULTIES.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                      difficulty === lvl
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Question Count Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Number of Questions
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Max 50 at once
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {QUESTION_COUNTS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCount(num)}
                    className={`py-2.5 font-mono text-sm font-bold rounded-xl border transition-all tabular-nums cursor-pointer ${
                      count === num
                        ? 'bg-racing-600 border-racing-600 text-white shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto-Save Option */}
            <label className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSaveOnGenerate}
                onChange={(e) => setAutoSaveOnGenerate(e.target.checked)}
                className="w-4 h-4 accent-racing-600 rounded"
              />
              <span className="font-medium">
                Save generated quiz to Saved Quizzes library automatically
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-sm text-red-900 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Generate & Save / Start Buttons */}
            <div className="space-y-2.5 pt-1">
              <motion.button
                type="submit"
                disabled={isGenerating}
                whileHover={{ scale: isGenerating ? 1 : 1.02 }}
                whileTap={{ scale: isGenerating ? 1 : 0.98 }}
                className="relative overflow-hidden w-full flex items-center justify-center gap-2.5 px-6 py-3.5 text-base font-bold text-white bg-racing-600 rounded-xl hover:bg-racing-700 disabled:opacity-70 cursor-pointer transition-colors shadow-md shadow-racing-600/20"
              >
                {isGenerating && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer-sweep pointer-events-none"
                  />
                )}
                {isGenerating ? (
                  <>
                    <Sparkles className="w-5 h-5 animate-spin" />
                    <span>Generating {count} {difficulty} Questions...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Generate &amp; Start {count}-MCQ Quiz</span>
                  </>
                )}
              </motion.button>

              <button
                type="button"
                disabled={isGenerating || isSaving}
                onClick={() => void runGeneration(false)}
                className="w-full flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-carbon-950 hover:bg-boost-600 rounded-xl disabled:opacity-60 cursor-pointer transition-colors"
              >
                <Bookmark className="w-4 h-4 text-boost-400" />
                <span>Generate &amp; Save Quiz Only</span>
              </button>

              <p className="text-xs text-center text-slate-500">
                Larger sets (40–50 questions) may take 15–30 seconds to build from PDFs or images.
              </p>
            </div>
          </div>
        </section>
      </form>
    </main>
  );
};
