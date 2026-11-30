import React, { useEffect, useRef } from 'react';
import { Bot, User, CheckCircle2, AlertTriangle, Radio } from 'lucide-react';

export const TranscriptPanel = ({
  messages = [],
  signalRConnected = false,
  isAIThinking = false,
}) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAIThinking]);

  return (
    <div className="card shadow-sm border-0 h-100 d-flex flex-column bg-white">
      {/* Header */}
      <div className="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
        <div className="d-flex align-items-center gap-2">
          <h6 className="fw-bold mb-0 text-dark">Live Interview Transcript</h6>
          <span className="badge bg-secondary-subtle text-secondary small">
            {messages.length} exchanges
          </span>
        </div>

        {/* SignalR Live Status Indicator */}
        <div className="d-flex align-items-center gap-1 small">
          <Radio
            size={14}
            className={signalRConnected ? 'text-success animate-pulse' : 'text-danger'}
          />
          <span className={signalRConnected ? 'text-success fw-semibold' : 'text-danger'}>
            {signalRConnected ? 'SignalR Live' : 'SignalR Disconnected'}
          </span>
        </div>
      </div>

      {/* Message List */}
      <div
        className="card-body p-3 overflow-y-auto d-flex flex-column gap-3"
        style={{ maxHeight: '550px', minHeight: '380px' }}
      >
        {messages.length === 0 ? (
          <div className="text-center text-muted my-auto py-5">
            <Bot size={40} className="mb-2 text-secondary opacity-50" />
            <p className="mb-1 fw-semibold">No interview questions yet</p>
            <p className="small text-secondary">
              Click &quot;Start Interview Session&quot; to begin your AI voice interview.
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isAI = msg.speaker === 'AI' || msg.speaker === 'Interviewer';
            return (
              <div
                key={index}
                className={`d-flex gap-2 ${isAI ? 'justify-content-start' : 'justify-content-end'}`}
              >
                {isAI && (
                  <div
                    className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm"
                    style={{ width: '36px', height: '36px' }}
                  >
                    <Bot size={20} />
                  </div>
                )}

                <div
                  className={`p-3 rounded-4 shadow-sm ${
                    isAI
                      ? 'bg-light border text-dark'
                      : 'bg-primary text-white'
                  }`}
                  style={{ maxWidth: '82%' }}
                >
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                    <span
                      className={`badge small ${
                        isAI ? 'bg-primary-subtle text-primary' : 'bg-white bg-opacity-25 text-white'
                      }`}
                    >
                      {isAI ? msg.title || 'AI Interviewer' : 'You (Candidate)'}
                    </span>
                    {msg.timestamp && (
                      <span className={`small ${isAI ? 'text-muted' : 'text-white-50'}`} style={{ fontSize: '0.75rem' }}>
                        {msg.timestamp}
                      </span>
                    )}
                  </div>

                  <p className="mb-1" style={{ whiteSpace: 'pre-line' }}>
                    {msg.text}
                  </p>

                  {/* Optional Technical / Grammar Feedback Snippet */}
                  {msg.feedback && (
                    <div className="mt-2 pt-2 border-top border-secondary-subtle small">
                      {msg.feedback.technicalScore !== undefined && (
                        <div className="d-flex gap-3 mb-1 fw-semibold">
                          <span className="text-primary">
                            Tech: {msg.feedback.technicalScore}/10
                          </span>
                          <span className="text-success">
                            Comm: {msg.feedback.communicationScore}/10
                          </span>
                        </div>
                      )}
                      {msg.feedback.correctedEnglish && (
                        <div className="bg-white p-2 rounded border small text-dark mt-1">
                          <span className="fw-bold text-success d-block">Suggested Phrasing:</span>
                          <span className="fst-italic">{msg.feedback.correctedEnglish}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {!isAI && (
                  <div
                    className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm"
                    style={{ width: '36px', height: '36px' }}
                  >
                    <User size={18} />
                  </div>
                )}
              </div>
            );
          })
        )}

        {isAIThinking && (
          <div className="d-flex gap-2 align-items-center text-muted small py-2">
            <div
              className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
              style={{ width: '28px', height: '28px' }}
            >
              <Bot size={16} />
            </div>
            <div className="spinner-grow spinner-grow-sm text-primary" role="status" />
            <span className="fst-italic">AI is evaluating your answer and generating next question...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
};
export default TranscriptPanel;
