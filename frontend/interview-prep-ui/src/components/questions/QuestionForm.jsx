import React, { useState, useEffect } from 'react';
import { CATEGORIES, DIFFICULTIES, STATUSES, TYPES, getStatusLabel } from './QuestionFilters';
import { X, Check } from 'lucide-react';

export const QuestionForm = ({ isOpen, onClose, onSave, question = null, isSaving = false }) => {
  const [formData, setFormData] = useState({
    questionText: '',
    category: 'CSharp',
    difficultyLevel: 'Medium',
    practiceStatus: 'NotPracticed',
    questionType: 'Theory',
    codeSnippet: '',
    expectedOutput: '',
    idealAnswer: '',
    tags: '',
  });

  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (question) {
      setFormData({
        questionText: question.questionText || '',
        category: question.category || 'CSharp',
        difficultyLevel: question.difficultyLevel || 'Medium',
        practiceStatus: question.practiceStatus || 'NotPracticed',
        questionType: question.questionType || 'Theory',
        codeSnippet: question.codeSnippet || '',
        expectedOutput: question.expectedOutput || '',
        idealAnswer: question.idealAnswer || '',
        tags: question.tags || '',
      });
    } else {
      setFormData({
        questionText: '',
        category: 'CSharp',
        difficultyLevel: 'Medium',
        practiceStatus: 'NotPracticed',
        questionType: 'Theory',
        codeSnippet: '',
        expectedOutput: '',
        idealAnswer: '',
        tags: '',
      });
    }
    setValidationError('');
  }, [question, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.questionText.trim()) {
      setValidationError('Question text is required.');
      return;
    }
    if (!formData.category) {
      setValidationError('Category is required.');
      return;
    }

    onSave(formData);
  };

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 1050 }}
      tabIndex="-1"
    >
      <div
        className="modal-dialog modal-lg modal-dialog-centered"
        style={{ maxHeight: '92vh', margin: '1.75rem auto' }}
      >
        <div
          className="modal-content shadow border-0"
          style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        >
          {/* Header */}
          <div className="modal-header border-bottom py-3 bg-white flex-shrink-0">
            <h5 className="modal-title fw-bold text-dark">
              {question ? 'Edit Question' : 'Add New Question'}
            </h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isSaving}
              aria-label="Close"
            />
          </div>

          {/* Form with Flex Layout */}
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', overflow: 'hidden', minHeight: 0 }}
          >
            {/* Scrollable Body */}
            <div
              className="modal-body p-4"
              style={{ overflowY: 'auto', flex: '1 1 auto' }}
            >
              {validationError && (
                <div className="alert alert-danger py-2 small" role="alert">
                  {validationError}
                </div>
              )}

              {/* Row 1: Category, Difficulty, Type */}
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label small fw-semibold text-secondary">
                    Category <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    required
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-semibold text-secondary">Difficulty</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.difficultyLevel}
                    onChange={(e) => handleChange('difficultyLevel', e.target.value)}
                  >
                    {DIFFICULTIES.filter((d) => d !== 'All').map((diff) => (
                      <option key={diff} value={diff}>
                        {diff}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-semibold text-secondary">Question Type</label>
                  <select
                    className="form-select form-select-sm"
                    value={formData.questionType}
                    onChange={(e) => handleChange('questionType', e.target.value)}
                  >
                    {TYPES.filter((t) => t !== 'All').map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Question Text */}
              <div className="mb-3">
                <label className="form-label small fw-semibold text-secondary">
                  Question Text <span className="text-danger">*</span>
                </label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="e.g. What is the difference between Task.Run and Task.Factory.StartNew in C#?"
                  value={formData.questionText}
                  onChange={(e) => handleChange('questionText', e.target.value)}
                  required
                />
              </div>

              {/* Row 3: Code Snippet (Optional) */}
              <div className="mb-3">
                <label className="form-label small fw-semibold text-secondary">
                  Code Snippet (Optional)
                </label>
                <textarea
                  className="form-control font-monospace small bg-light"
                  rows="3"
                  placeholder="Paste C# or React code snippet if applicable..."
                  value={formData.codeSnippet}
                  onChange={(e) => handleChange('codeSnippet', e.target.value)}
                />
              </div>

              {/* Row 4: Expected Output (Optional) */}
              <div className="mb-3">
                <label className="form-label small fw-semibold text-secondary">
                  Expected Output (Optional)
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm font-monospace"
                  placeholder="e.g. true, false, compilation error"
                  value={formData.expectedOutput}
                  onChange={(e) => handleChange('expectedOutput', e.target.value)}
                />
              </div>

              {/* Row 5: Ideal Answer */}
              <div className="mb-3">
                <label className="form-label small fw-semibold text-secondary">
                  Ideal Answer / Key Points Guide
                </label>
                <textarea
                  className="form-control small"
                  rows="3"
                  placeholder="Key concepts, best practices, and explanation that the candidate should cover..."
                  value={formData.idealAnswer}
                  onChange={(e) => handleChange('idealAnswer', e.target.value)}
                />
              </div>

              {/* Row 6: Tags & Practice Status */}
              <div className="row g-3">
                <div className="col-md-7">
                  <label className="form-label small fw-semibold text-secondary">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="e.g. Async, MultiThreading, Performance"
                    value={formData.tags}
                    onChange={(e) => handleChange('tags', e.target.value)}
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label small fw-semibold text-secondary">
                    Practice Status
                  </label>
                  <select
                    className="form-select form-select-sm fw-semibold"
                    value={formData.practiceStatus}
                    onChange={(e) => handleChange('practiceStatus', e.target.value)}
                  >
                    {STATUSES.filter((s) => s !== 'All').map((st) => (
                      <option key={st} value={st}>
                        {getStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Always-visible Footer */}
            <div className="modal-footer border-top py-2 px-4 bg-light flex-shrink-0 d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm px-3"
                onClick={onClose}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm d-flex align-items-center gap-1 px-4 fw-semibold"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-1" role="status" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span>{question ? 'Update Question' : 'Save Question'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default QuestionForm;
