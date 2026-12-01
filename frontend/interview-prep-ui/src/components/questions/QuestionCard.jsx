import React, { useState } from 'react';
import {
  Code,
  Tag,
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const QuestionCard = ({ question, onEdit, onDelete, onStatusChange }) => {
  const [showIdealAnswer, setShowIdealAnswer] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Difficulty badge coloring
  const getDifficultyBadge = (diff) => {
    switch (diff?.toLowerCase()) {
      case 'easy':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'medium':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'hard':
        return 'bg-danger-subtle text-danger border border-danger-subtle';
      default:
        return 'bg-secondary-subtle text-secondary';
    }
  };

  // Status badge coloring
  const getStatusBadge = (status) => {
    switch (status) {
      case 'InterviewMaPuchay':
        return 'bg-warning text-dark border border-warning fw-bold';
      case 'Regular':
        return 'bg-info bg-opacity-75 text-dark border border-info fw-semibold';
      case 'Practiced':
        return 'bg-success text-white';
      case 'InProgress':
        return 'bg-primary text-white';
      case 'NeedsRevision':
        return 'bg-danger text-white';
      default:
        return 'bg-secondary text-white';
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

  return (
    <div className="card shadow-sm border-0 mb-3 bg-white h-100">
      <div className="card-body p-4 d-flex flex-column">
        {/* Header Badges & Actions */}
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="badge bg-primary-subtle text-primary fw-semibold">
              {question.category}
            </span>
            <span className={`badge ${getDifficultyBadge(question.difficultyLevel)}`}>
              {question.difficultyLevel}
            </span>
            <span className="badge bg-light text-dark border">
              {question.questionType}
            </span>
          </div>

          <div className="d-flex align-items-center gap-1">
            <button
              onClick={() => onEdit(question)}
              className="btn btn-outline-secondary btn-sm p-1 rounded"
              title="Edit question"
            >
              <Edit2 size={15} />
            </button>
            <button
              onClick={() => onDelete(question.questionId)}
              className="btn btn-outline-danger btn-sm p-1 rounded"
              title="Delete question"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Question Text */}
        <h6 className="fw-bold text-dark mt-2 mb-3" style={{ lineHeight: 1.5 }}>
          {question.questionText}
        </h6>

        {/* Code Snippet (if available) */}
        {question.codeSnippet && (
          <div className="mb-3">
            <div className="d-flex align-items-center gap-1 text-muted small mb-1">
              <Code size={14} />
              <span>Code Snippet:</span>
            </div>
            <pre
              className="p-3 rounded bg-dark text-light small mb-0 font-monospace"
              style={{ maxHeight: '160px', overflowY: 'auto' }}
            >
              <code>{question.codeSnippet}</code>
            </pre>
          </div>
        )}

        {/* Expected Output (if available) */}
        {question.expectedOutput && (
          <div className="mb-3 p-2 bg-light rounded border small">
            <strong className="text-secondary">Expected Output: </strong>
            <span className="font-monospace text-dark">{question.expectedOutput}</span>
          </div>
        )}

        {/* Tags */}
        {tagsList.length > 0 && (
          <div className="d-flex flex-wrap align-items-center gap-1 mb-3">
            <Tag size={13} className="text-muted me-1" />
            {tagsList.map((tag, idx) => (
              <span key={idx} className="badge bg-light text-secondary border small">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer: Status Dropdown & Ideal Answer Toggle */}
        <div className="mt-auto pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2">
          {/* Status Dropdown */}
          <div className="d-flex align-items-center gap-2">
            <span className="small text-muted">Status:</span>
            <select
              className={`form-select form-select-sm w-auto fw-semibold ${getStatusBadge(
                question.practiceStatus
              )}`}
              style={{ fontSize: '0.8rem', cursor: 'pointer' }}
              value={question.practiceStatus}
              onChange={handleStatusSelect}
              disabled={isUpdatingStatus}
            >
              <option value="InterviewMaPuchay" className="bg-white text-dark">
                🔥 Interview ma puchay
              </option>
              <option value="Regular" className="bg-white text-dark">
                Regular
              </option>
              <option value="NotPracticed" className="bg-white text-dark">
                Not Practiced
              </option>
              <option value="InProgress" className="bg-white text-dark">
                In Progress
              </option>
              <option value="Practiced" className="bg-white text-dark">
                Practiced
              </option>
              <option value="NeedsRevision" className="bg-white text-dark">
                Needs Revision
              </option>
            </select>
          </div>

          {/* Toggle Ideal Answer */}
          {question.idealAnswer && (
            <button
              onClick={() => setShowIdealAnswer(!showIdealAnswer)}
              className="btn btn-link btn-sm text-decoration-none text-primary p-0 d-flex align-items-center gap-1"
            >
              <span>{showIdealAnswer ? 'Hide Answer' : 'View Ideal Answer'}</span>
              {showIdealAnswer ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          )}
        </div>

        {/* Ideal Answer Accordion Box */}
        {showIdealAnswer && question.idealAnswer && (
          <div className="mt-3 p-3 bg-primary bg-opacity-10 rounded border border-primary-subtle small">
            <strong className="text-primary d-block mb-1">Ideal Answer Guide:</strong>
            <p className="mb-0 text-dark" style={{ whiteSpace: 'pre-line' }}>
              {question.idealAnswer}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
export default QuestionCard;
