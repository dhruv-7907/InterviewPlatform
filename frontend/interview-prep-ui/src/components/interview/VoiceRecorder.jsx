import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Send, RotateCcw, AlertCircle, Edit3 } from 'lucide-react';

export const VoiceRecorder = ({
  isListening,
  transcript,
  interimTranscript,
  onStartListening,
  onStopListening,
  onSubmitAnswer,
  onResetTranscript,
  onChangeTranscript,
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
    if (disabled) return;
    if (isListening) {
      onStopListening();
    } else {
      setIsManualEdit(false);
      onStartListening();
    }
  };

  const handleSubmit = () => {
    if (isListening) {
      onStopListening();
    }
    const finalAnswer = transcript.trim() || interimTranscript.trim();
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

      {/* Main Mic Button & Pulse Animation */}
      <div className="d-flex flex-column align-items-center justify-content-center my-3">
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
            disabled={disabled || isSubmitting}
            className={`btn rounded-circle d-flex align-items-center justify-content-center shadow ${
              isListening ? 'btn-danger' : 'btn-primary'
            }`}
            style={{ width: '85px', height: '85px', zIndex: 2, transition: 'all 0.3s ease' }}
          >
            {isListening ? <Mic size={38} className="text-white" /> : <MicOff size={34} className="text-white" />}
          </button>
        </div>

        <p className="mt-3 mb-1 fw-bold text-dark">
          {isListening ? (
            <span className="text-danger d-flex align-items-center gap-1">
              <span className="spinner-grow spinner-grow-sm text-danger" role="status" />
              Listening to your answer... Click mic when done
            </span>
          ) : (
            'Click microphone to start speaking'
          )}
        </p>
        <span className="text-muted small">Free browser Web Speech API • Speak naturally in English</span>
      </div>

      {/* Live Transcript / Speech Display Box */}
      <div className="mt-2">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <label className="form-label small fw-semibold text-secondary mb-0">Your Voice Answer:</label>
          <button
            type="button"
            className="btn btn-link btn-sm text-decoration-none text-muted p-0 d-flex align-items-center gap-1"
            onClick={() => setIsManualEdit(!isManualEdit)}
          >
            <Edit3 size={14} />
            <span className="small">{isManualEdit ? 'Voice Mode' : 'Type / Edit'}</span>
          </button>
        </div>

        {isManualEdit ? (
          <textarea
            className="form-control"
            rows="4"
            placeholder="Edit or type your answer here..."
            value={transcript}
            onChange={(e) => onChangeTranscript && onChangeTranscript(e.target.value)}
            disabled={isSubmitting}
          />
        ) : (
          <div
            className={`p-3 rounded border bg-light ${
              isListening ? 'border-danger bg-opacity-25' : 'border-secondary-subtle'
            }`}
            style={{ minHeight: '90px', maxHeight: '140px', overflowY: 'auto' }}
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
          disabled={!currentText || isSubmitting || disabled}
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
