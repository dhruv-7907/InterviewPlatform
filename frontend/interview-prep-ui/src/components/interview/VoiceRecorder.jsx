import React, { useState } from 'react';
import { Mic, MicOff, Send, RotateCcw, AlertCircle, Edit3, Sparkles, CheckCircle2, Globe } from 'lucide-react';

const ACCENT_OPTIONS = [
  { value: 'en-IN', label: '🇮🇳 English (India)' },
  { value: 'en-US', label: '🇺🇸 English (US)' },
  { value: 'en-GB', label: '🇬🇧 English (UK)' },
];

export const VoiceRecorder = ({
  isListening,
  transcript,
  interimTranscript,
  onStartListening,
  onStopListening,
  onSubmitAnswer,
  onResetTranscript,
  onChangeTranscript,
  speechLang = 'en-IN',
  onChangeSpeechLang,
  aiRefineEnabled = true,
  onToggleAiRefine,
  isTranscribing = false,
  speechAiVerified = false,
  hasRecordedAudio = false,
  onRefineWithAi,
  isSubmitting = false,
  disabled = false,
  errorMessage = null,
}) => {
  const [isManualEdit, setIsManualEdit] = useState(false);

  // Combined live text
  const currentText = isManualEdit
    ? transcript
    : interimTranscript
    ? `${transcript} ${interimTranscript}`.trim()
    : transcript;

  const handleMicToggle = () => {
    if (disabled || isTranscribing) return;
    if (isListening) {
      onStopListening();
    } else {
      setIsManualEdit(false);
      onStartListening();
    }
  };

  const handleSubmit = () => {
    const finalAnswer = isManualEdit
      ? transcript.trim()
      : `${transcript} ${interimTranscript}`.trim();
    if (finalAnswer && onSubmitAnswer) {
      onSubmitAnswer(finalAnswer);
    }
  };

  return (
    <div className="card shadow-sm border-0 p-4 bg-white h-100 d-flex flex-column justify-content-between" style={{ borderRadius: '16px' }}>
      {errorMessage && (
        <div className="alert alert-warning d-flex align-items-center gap-2 py-2 mb-3 small" role="alert">
          <AlertCircle size={18} className="text-warning flex-shrink-0" />
          <div>{errorMessage}</div>
        </div>
      )}

      {/* Speech Recognition Controls: Accent + AI HD Speech Accuracy */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-2 mb-2 border-bottom">
        <div className="d-flex align-items-center gap-1.5">
          <Globe size={14} className="text-secondary" />
          <select
            aria-label="Speech recognition accent"
            className="form-select form-select-sm border-secondary-subtle py-0 px-2"
            style={{ width: 'auto', fontSize: '0.78rem', height: '28px' }}
            value={speechLang}
            onChange={(e) => onChangeSpeechLang && onChangeSpeechLang(e.target.value)}
            disabled={isSubmitting || isTranscribing}
          >
            {ACCENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {onToggleAiRefine && (
          <button
            type="button"
            onClick={() => onToggleAiRefine(!aiRefineEnabled)}
            disabled={isSubmitting || isTranscribing}
            className={`btn btn-sm d-flex align-items-center gap-1 py-0 px-2 ${
              aiRefineEnabled ? 'btn-primary bg-opacity-10 text-primary border-primary-subtle' : 'btn-outline-secondary'
            }`}
            style={{
              height: '28px',
              fontSize: '0.76rem',
              backgroundColor: aiRefineEnabled ? '#eff6ff' : undefined,
            }}
            title="Uses Gemini AI audio recognition after speaking so technical words like cache, Redis, LINQ, C# are transcribed accurately"
          >
            <Sparkles size={13} />
            <span className="fw-semibold">AI HD Voice: {aiRefineEnabled ? 'ON' : 'OFF'}</span>
          </button>
        )}
      </div>

      {/* Main Mic Button & Pulse Animation */}
      <div className="d-flex flex-column align-items-center justify-content-center my-2">
        <div className="position-relative d-flex align-items-center justify-content-center">
          {isListening && (
            <div
              className="position-absolute rounded-circle bg-danger opacity-25"
              style={{
                width: '120px',
                height: '120px',
                animation: 'pulse 1.5s infinite',
              }}
            />
          )}

          <button
            type="button"
            onClick={handleMicToggle}
            disabled={disabled || isSubmitting || isTranscribing}
            className={`btn rounded-circle d-flex align-items-center justify-content-center shadow ${
              isListening ? 'btn-danger' : 'btn-primary'
            }`}
            style={{ width: '85px', height: '85px', zIndex: 2, transition: 'all 0.3s ease' }}
          >
            {isListening ? <Mic size={38} className="text-white" /> : <MicOff size={34} className="text-white" />}
          </button>
        </div>

        <p className="mt-3 mb-1 fw-bold text-dark text-center">
          {isTranscribing ? (
            <span className="text-primary d-flex align-items-center gap-2">
              <span className="spinner-border spinner-border-sm text-primary" role="status" />
              Refining technical words with AI...
            </span>
          ) : isListening ? (
            <span className="text-danger d-flex align-items-center gap-1">
              <span className="spinner-grow spinner-grow-sm text-danger" role="status" />
              Listening to your answer... Click mic when done
            </span>
          ) : (
            'Click microphone to start speaking'
          )}
        </p>
        <span className="text-muted small text-center">
          {aiRefineEnabled
            ? 'Live captions + AI audio correction for tech terms (cache, Redis, .NET)'
            : 'Context-aware browser speech recognition • Click Type / Edit anytime'}
        </span>
      </div>

      {/* Live Transcript / Speech Display Box */}
      <div className="mt-2">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <div className="d-flex align-items-center gap-2">
            <label className="form-label small fw-semibold text-secondary mb-0">Your Voice Answer:</label>
            {speechAiVerified && !isTranscribing && (
              <span className="badge bg-success-subtle text-success border border-success-subtle d-flex align-items-center gap-1" style={{ fontSize: '0.7rem' }}>
                <CheckCircle2 size={11} />
                AI Verified
              </span>
            )}
          </div>

          <div className="d-flex align-items-center gap-3">
            {hasRecordedAudio && !isListening && !isTranscribing && !speechAiVerified && onRefineWithAi && (
              <button
                type="button"
                className="btn btn-link btn-sm text-decoration-none text-primary p-0 d-flex align-items-center gap-1"
                onClick={onRefineWithAi}
                disabled={isSubmitting}
              >
                <Sparkles size={13} />
                <span className="small fw-semibold">Fix Words with AI</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-link btn-sm text-decoration-none text-muted p-0 d-flex align-items-center gap-1"
              onClick={() => setIsManualEdit(!isManualEdit)}
              disabled={isTranscribing}
            >
              <Edit3 size={14} />
              <span className="small">{isManualEdit ? 'Voice Mode' : 'Type / Edit'}</span>
            </button>
          </div>
        </div>

        {isManualEdit ? (
          <textarea
            className="form-control"
            rows="4"
            placeholder="Edit or type your answer here..."
            value={transcript}
            onChange={(e) => onChangeTranscript && onChangeTranscript(e.target.value)}
            disabled={isSubmitting || isTranscribing}
          />
        ) : (
          <div
            className={`p-3 rounded border bg-light ${
              isListening ? 'border-danger bg-opacity-25' : 'border-secondary-subtle'
            }`}
            style={{ minHeight: '90px', maxHeight: '140px', overflowY: 'auto', cursor: !isListening ? 'text' : 'default' }}
            onClick={() => {
              if (!isListening && !isTranscribing && currentText) {
                setIsManualEdit(true);
              }
            }}
            title={!isListening && currentText ? 'Click to edit text' : undefined}
          >
            {currentText ? (
              <p className="mb-0 text-dark">
                <span>{transcript}</span>
                {interimTranscript && (
                  <span className="text-muted fst-italic"> {interimTranscript}...</span>
                )}
              </p>
            ) : (
              <p className="text-muted fst-italic mb-0 small">
                Your spoken words will appear here in real time...
              </p>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
        <button
          type="button"
          onClick={onResetTranscript}
          disabled={!currentText || isSubmitting || isTranscribing || disabled}
          className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
        >
          <RotateCcw size={15} />
          <span>Clear</span>
        </button>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!currentText.trim() || isSubmitting || disabled}
          className="btn btn-success d-flex align-items-center gap-2 px-4 shadow-sm"
        >
          {isSubmitting ? (
            <>
              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              <span>Evaluating...</span>
            </>
          ) : isTranscribing ? (
            <>
              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              <span>Refining Audio...</span>
            </>
          ) : (
            <>
              <Send size={16} />
              <span className="fw-semibold">Submit Answer</span>
            </>
          )}
        </button>
      </div>

      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.9); opacity: 0.5; }
          50% { transform: scale(1.3); opacity: 0.15; }
          100% { transform: scale(0.9); opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};
export default VoiceRecorder;
