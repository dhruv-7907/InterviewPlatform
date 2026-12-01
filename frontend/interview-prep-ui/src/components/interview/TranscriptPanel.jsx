import React, { useEffect, useRef } from 'react';
import { Bot, User, CheckCircle2, AlertTriangle, Radio, Sparkles, BookOpen } from 'lucide-react';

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
                  style={{ maxWidth: '85%' }}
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

                  {/* Detailed Technical & English Grammar Feedback */}
                  {msg.feedback && (
                    <div className="mt-3 pt-2 border-top border-secondary-subtle small">
                      {/* Scores & Concept Status */}
                      {(msg.feedback.technicalScore !== undefined ||
                        msg.feedback.communicationScore !== undefined ||
                        msg.feedback.conceptStatus) && (
                        <div className="d-flex flex-wrap gap-2 mb-2 fw-semibold">
                          {msg.feedback.conceptStatus && (
                            <span
                              className={`badge border py-1 px-2 ${
                                msg.feedback.conceptStatus === 'Correct'
                                  ? 'bg-success bg-opacity-10 text-success border-success-subtle'
                                  : msg.feedback.conceptStatus === 'Partial'
                                  ? 'bg-warning bg-opacity-10 text-warning-emphasis border-warning-subtle'
                                  : 'bg-danger bg-opacity-10 text-danger border-danger-subtle'
                              }`}
                            >
                              Concept: {msg.feedback.conceptStatus}
                            </span>
                          )}
                          {msg.feedback.technicalScore !== undefined && (
                            <span className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle py-1 px-2">
                              Technical: {msg.feedback.technicalScore}/10
                            </span>
                          )}
                          {msg.feedback.communicationScore !== undefined && (
                            <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle py-1 px-2">
                              Communication: {msg.feedback.communicationScore}/10
                            </span>
                          )}
                        </div>
                      )}

                      {/* Technical feedback */}
                      {msg.feedback.technicalFeedback && (
                        <div className="mb-2 text-secondary">
                          <strong className="text-dark">Technical Evaluation: </strong>
                          {msg.feedback.technicalFeedback}
                        </div>
                      )}

                      {/* Grammar Mistakes (Su misteck ch) */}
                      {msg.feedback.grammarMistakes && msg.feedback.grammarMistakes.length > 0 && (
                        <div className="bg-danger bg-opacity-10 text-danger p-2 rounded border border-danger-subtle mb-2">
                          <div className="d-flex align-items-center gap-1 fw-bold mb-1">
                            <AlertTriangle size={14} />
                            <span>Grammar Mistakes Identified:</span>
                          </div>
                          <ul className="mb-0 ps-3">
                            {msg.feedback.grammarMistakes.map((mistake, mIdx) => (
                              <li key={mIdx}>{mistake}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Corrected Professional English */}
                      {msg.feedback.correctedEnglish && (
                        <div className="bg-success bg-opacity-10 text-dark p-2 rounded border border-success-subtle mb-2">
                          <div className="d-flex align-items-center gap-1 fw-bold text-success mb-1">
                            <Sparkles size={14} />
                            <span>Better / Professional English Phrasing:</span>
                          </div>
                          <div className="fst-italic ps-1 text-dark">
                            &quot;{msg.feedback.correctedEnglish}&quot;
                          </div>
                        </div>
                      )}

                      {/* English Suggestion Coaching Tip */}
                      {msg.feedback.englishSuggestion && (
                        <div className="bg-info bg-opacity-10 text-dark p-2 rounded border border-info-subtle">
                          <div className="d-flex align-items-center gap-1 fw-bold text-primary mb-1">
                            <BookOpen size={14} />
                            <span>Speaking English Tip:</span>
                          </div>
                          <div className="ps-1">
                            {msg.feedback.englishSuggestion}
                          </div>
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
