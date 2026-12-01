import React, { useState } from 'react';
import {
  Code,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  Flame,
  Check,
} from 'lucide-react';

export const QuestionCard = ({ question, onEdit, onDelete, onStatusChange }) => {
  const [showIdealAnswer, setShowIdealAnswer] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const getDifficultyStyle = (diff) => {
    switch (diff?.toLowerCase()) {
      case 'easy':
        return { backgroundColor: '#dcfce7', color: '#15803d' };
      case 'medium':
        return { backgroundColor: '#fef3c7', color: '#b45309' };
      case 'hard':
        return { backgroundColor: '#fee2e2', color: '#b91c1c' };
      default:
        return { backgroundColor: '#f1f5f9', color: '#475569' };
    }
  };

  const getStatusMeta = (status) => {
    switch (status) {
      case 'InterviewMaPuchay':
        return {
          label: 'Frequently asked',
          icon: <Flame size={13} strokeWidth={2} style={{ color: '#ea580c' }} />,
          style: { backgroundColor: '#fef3c7', color: '#92400e' },
        };
      case 'Practiced':
        return {
          label: 'Practiced',
          icon: <Check size={13} strokeWidth={2.2} style={{ color: '#15803d' }} />,
          style: { backgroundColor: '#dcfce7', color: '#166534' },
        };
      case 'Regular':
        return {
          label: 'Regular',
          icon: null,
          style: { backgroundColor: '#e0f2fe', color: '#0369a1' },
        };
      case 'InProgress':
        return {
          label: 'In progress',
          icon: null,
          style: { backgroundColor: '#eff6ff', color: '#2563eb' },
        };
      case 'NeedsRevision':
        return {
          label: 'Needs revision',
          icon: null,
          style: { backgroundColor: '#fee2e2', color: '#b91c1c' },
        };
      case 'NotPracticed':
      default:
        return {
          label: 'Not practiced',
          icon: null,
          style: { backgroundColor: '#f1f5f9', color: '#475569' },
        };
    }
  };

  const handleStatusSelect = async (e) => {
    const newStatus = e.target.value;
    setIsUpdatingStatus(true);
    try {
      await onStatusChange(question.questionId, newStatus);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const tagsList = question.tags
    ? question.tags.split(',').map((t) => t.trim()).filter(Boolean)
    : [];

  const statusMeta = getStatusMeta(question.practiceStatus);

  const chipStyle = {
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 500,
    padding: '4px 8px',
    lineHeight: 1.2,
  };

  return (
    <div
      className="bg-white h-100 d-flex flex-column"
      style={{
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
      }}
    >
      {/* Header Badges & Actions */}
      <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span style={{ ...chipStyle, backgroundColor: '#eff6ff', color: '#2563eb' }}>
            {question.category}
          </span>
          <span style={{ ...chipStyle, ...getDifficultyStyle(question.difficultyLevel) }}>
            {question.difficultyLevel}
          </span>
          <span style={{ ...chipStyle, backgroundColor: '#f1f5f9', color: '#475569' }}>
            {question.questionType}
          </span>
        </div>

        <div className="d-flex align-items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={() => onEdit(question)}
            className="btn p-0 d-flex align-items-center justify-content-center"
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              color: '#ea580c',
            }}
            title="Edit question"
          >
            <Pencil size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(question.questionId)}
            className="btn p-0 d-flex align-items-center justify-content-center"
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              color: '#64748b',
            }}
            title="Delete question"
          >
            <Trash2 size={14} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Question Title */}
      <h6
        className="mb-3"
        style={{
          fontSize: '17px',
          fontWeight: 600,
          color: '#0f172a',
          lineHeight: 1.4,
        }}
      >
        {question.questionText}
      </h6>

      {/* Code Snippet (if available) */}
      {question.codeSnippet && (
        <div className="mb-3">
          <div className="d-flex align-items-center gap-1 mb-1" style={{ fontSize: '12px', color: '#64748b' }}>
            <Code size={13} strokeWidth={1.75} />
            <span>Code snippet</span>
          </div>
          <pre
            className="p-3 rounded bg-dark text-light small mb-0 font-monospace"
            style={{ maxHeight: '150px', overflowY: 'auto', borderRadius: '10px' }}
          >
            <code>{question.codeSnippet}</code>
          </pre>
        </div>
      )}

      {/* Expected Output (if available) */}
      {question.expectedOutput && (
        <div
          className="mb-3 p-2 small"
          style={{
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            color: '#0f172a',
          }}
        >
          <strong style={{ color: '#64748b' }}>Expected output: </strong>
          <span className="font-monospace">{question.expectedOutput}</span>
        </div>
      )}

      {/* Tags */}
      {tagsList.length > 0 && (
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          {tagsList.map((tag, idx) => (
            <span
              key={idx}
              style={{
                borderRadius: '6px',
                backgroundColor: '#f1f5f9',
                color: '#64748b',
                fontSize: '12px',
                fontWeight: 400,
                padding: '3px 8px',
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer: Status Pill Selector & Ideal Answer Toggle */}
      <div className="mt-auto pt-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div
          className="position-relative d-inline-flex align-items-center gap-1"
          style={{
            ...statusMeta.style,
            borderRadius: '8px',
            padding: '5px 10px',
            fontSize: '12.5px',
            fontWeight: 600,
            opacity: isUpdatingStatus ? 0.65 : 1,
          }}
          title="Click to change status"
        >
          {statusMeta.icon}
          <span>{statusMeta.label}</span>
          <select
            aria-label="Question status"
            className="position-absolute top-0 start-0 w-100 h-100 opacity-0"
            style={{ cursor: 'pointer' }}
            value={question.practiceStatus}
            onChange={handleStatusSelect}
            disabled={isUpdatingStatus}
          >
            <option value="InterviewMaPuchay">Frequently asked</option>
            <option value="Regular">Regular</option>
            <option value="NotPracticed">Not practiced</option>
            <option value="InProgress">In progress</option>
            <option value="Practiced">Practiced</option>
            <option value="NeedsRevision">Needs revision</option>
          </select>
        </div>

        {question.idealAnswer && (
          <button
            type="button"
            onClick={() => setShowIdealAnswer((prev) => !prev)}
            className="btn btn-link text-decoration-none p-0 d-flex align-items-center gap-1"
            style={{ fontSize: '13px', fontWeight: 500, color: '#2563eb' }}
          >
            <span>{showIdealAnswer ? 'Hide ideal answer' : 'View ideal answer'}</span>
            {showIdealAnswer ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        )}
      </div>

      {/* Ideal Answer Accordion Box */}
      {showIdealAnswer && question.idealAnswer && (
        <div
          className="mt-3 p-3 small"
          style={{
            backgroundColor: '#f8fafc',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
          }}
        >
          <strong className="d-block mb-1" style={{ color: '#2563eb', fontSize: '12px' }}>
            Ideal Answer Guide
          </strong>
          <p className="mb-0" style={{ whiteSpace: 'pre-line', color: '#0f172a', fontSize: '14px', lineHeight: 1.5 }}>
            {question.idealAnswer}
          </p>
        </div>
      )}
    </div>
  );
};
export default QuestionCard;
