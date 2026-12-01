import React, { useState, useEffect, useCallback } from 'react';
import { questionsApi } from '../api/questionsApi';
import QuestionCard from '../components/questions/QuestionCard';
import QuestionForm from '../components/questions/QuestionForm';
import QuestionFilters, { CATEGORIES } from '../components/questions/QuestionFilters';
import Loader from '../components/common/Loader';
import {
  Plus,
  FileText,
  Sparkles,
  Flame,
} from 'lucide-react';

export const QuestionsPage = () => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  // Filters State
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    difficulty: 'All',
    status: 'All',
    type: 'All',
  });

  // Modal States for Add / Edit
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // PDF Upload Modal State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfCategory, setPdfCategory] = useState('All');
  const [pdfStatus, setPdfStatus] = useState('InterviewMaPuchay');
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);

  const showAlert = useCallback((type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  }, []);

  // Fetch Questions
  const loadQuestions = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.difficulty !== 'All') params.difficultyLevel = filters.difficulty;
      if (filters.status !== 'All') params.practiceStatus = filters.status;
      if (filters.type !== 'All') params.questionType = filters.type;

      const res = await questionsApi.getAll(params);
      if (res.success && res.data) {
        setQuestions(res.data);
      }
    } catch (err) {
      console.error('Failed to load questions:', err);
      showAlert('danger', 'Failed to load questions from database.');
    } finally {
      setLoading(false);
    }
  }, [filters, showAlert]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadQuestions();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadQuestions]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      category: 'All',
      difficulty: 'All',
      status: 'All',
      type: 'All',
    });
  };

  // Create / Update Question
  const handleSaveQuestion = async (formData) => {
    setIsSaving(true);
    try {
      if (editingQuestion) {
        await questionsApi.update(editingQuestion.questionId, formData);
        showAlert('success', 'Question updated successfully!');
      } else {
        await questionsApi.create(formData);
        showAlert('success', 'New question added to Question Bank!');
      }
      setIsFormOpen(false);
      setEditingQuestion(null);
      await loadQuestions();
    } catch (err) {
      console.error('Save failed:', err);
      showAlert('danger', err.response?.data?.message || 'Failed to save question.');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Question
  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm('Are you sure you want to delete this question?')) return;
    try {
      await questionsApi.delete(questionId);
      showAlert('info', 'Question removed from bank.');
      await loadQuestions();
    } catch (err) {
      console.error('Delete failed:', err);
      showAlert('danger', 'Failed to delete question.');
    }
  };

  // Quick Status Update
  const handleStatusChange = async (questionId, newStatus) => {
    try {
      await questionsApi.updateStatus(questionId, newStatus);
      setQuestions((prev) =>
        prev.map((q) => (q.questionId === questionId ? { ...q, practiceStatus: newStatus } : q))
      );
      showAlert('success', `Status updated to ${newStatus}`);
    } catch (err) {
      console.error('Status update failed:', err);
      showAlert('danger', 'Failed to update question status.');
    }
  };

  // PDF Import Handler
  const handleUploadPdf = async (e) => {
    e.preventDefault();
    if (!pdfFile) return;

    const data = new FormData();
    data.append('file', pdfFile);
    if (pdfCategory && pdfCategory !== 'All') {
      data.append('defaultCategory', pdfCategory);
    }
    data.append('defaultStatus', pdfStatus || 'InterviewMaPuchay');

    setIsUploadingPdf(true);
    try {
      const res = await questionsApi.uploadPdf(data);
      showAlert('success', res.message || 'PDF questions & answers imported successfully!');
      setIsPdfModalOpen(false);
      setPdfFile(null);
      await loadQuestions();
    } catch (err) {
      console.error('PDF upload failed:', err);
      showAlert('danger', err.response?.data?.message || 'Failed to process PDF. Please check document content.');
    } finally {
      setIsUploadingPdf(false);
    }
  };

  // Statistics calculation
  const totalCount = questions.length;
  const interviewCount = questions.filter((q) => q.practiceStatus === 'InterviewMaPuchay').length;
  const regularCount = questions.filter((q) => q.practiceStatus === 'Regular').length;
  const practicedCount = questions.filter((q) => q.practiceStatus === 'Practiced').length;

  return (
    <div className="ip-page-container">
      {/* Alert Notification */}
      {alert && (
        <div
          className={`alert alert-${alert.type} alert-dismissible fade show py-2 small mb-3`}
          style={{ borderRadius: '10px' }}
          role="alert"
        >
          {alert.message}
          <button type="button" className="btn-close" onClick={() => setAlert(null)} />
        </div>
      )}

      {/* Statistics Metric Row */}
      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3">
          <div
            className="bg-white d-flex justify-content-between align-items-center"
            style={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '14px 18px',
            }}
          >
            <span style={{ fontSize: '14px', fontWeight: 500, color: '#64748b' }}>Total questions</span>
            <span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{totalCount}</span>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div
            className="bg-white d-flex justify-content-between align-items-center"
            style={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '14px 18px',
            }}
          >
            <span className="d-flex align-items-center gap-1" style={{ fontSize: '14px', fontWeight: 500, color: '#64748b' }}>
              <Flame size={15} strokeWidth={1.75} style={{ color: '#ea580c' }} />
              <span>Frequently asked</span>
            </span>
            <span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{interviewCount}</span>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div
            className="bg-white d-flex justify-content-between align-items-center"
            style={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '14px 18px',
            }}
          >
            <span style={{ fontSize: '14px', fontWeight: 500, color: '#64748b' }}>Regular</span>
            <span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{regularCount}</span>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div
            className="bg-white d-flex justify-content-between align-items-center"
            style={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '14px 18px',
            }}
          >
            <span style={{ fontSize: '14px', fontWeight: 500, color: '#64748b' }}>Practiced</span>
            <span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{practicedCount}</span>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <QuestionFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      {/* Quick Actions */}
      <div className="d-flex flex-wrap justify-content-end align-items-center gap-2 mb-3">
        <button
          type="button"
          onClick={() => setIsPdfModalOpen(true)}
          className="btn bg-white d-flex align-items-center gap-1"
          style={{
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            fontSize: '13px',
            fontWeight: 500,
            color: '#0f172a',
            padding: '6px 12px',
          }}
          title="Upload PDF with Questions and Answers"
        >
          <FileText size={15} strokeWidth={1.75} className="text-danger" />
          <span>Upload Q&amp;A PDF</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingQuestion(null);
            setIsFormOpen(true);
          }}
          className="btn d-flex align-items-center gap-1 text-white"
          style={{
            borderRadius: '8px',
            backgroundColor: '#2563eb',
            fontSize: '13px',
            fontWeight: 600,
            padding: '6px 14px',
          }}
        >
          <Plus size={15} strokeWidth={2} />
          <span>Add question</span>
        </button>
      </div>

      {/* Question List */}
      {loading ? (
        <Loader message="Loading questions..." />
      ) : questions.length === 0 ? (
        <div
          className="bg-white p-5 text-center"
          style={{ borderRadius: '14px', border: '1px solid #e2e8f0' }}
        >
          <FileText size={44} className="text-secondary opacity-50 mx-auto mb-2" />
          <h5 className="fw-semibold" style={{ color: '#0f172a' }}>No questions match your filters</h5>
          <p className="small mb-3" style={{ color: '#64748b' }}>
            Try adjusting your search criteria, category, or clear all filters.
          </p>
          <button
            onClick={handleResetFilters}
            className="btn btn-sm text-white px-3"
            style={{ backgroundColor: '#2563eb', borderRadius: '8px' }}
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="row g-3">
          {questions.map((q) => (
            <div key={q.questionId} className="col-12 col-md-6 col-lg-4">
              <QuestionCard
                question={q}
                onEdit={(item) => {
                  setEditingQuestion(item);
                  setIsFormOpen(true);
                }}
                onDelete={handleDeleteQuestion}
                onStatusChange={handleStatusChange}
              />
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Question Modal */}
      <QuestionForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveQuestion}
        question={editingQuestion}
        isSaving={isSaving}
      />

      {/* PDF Upload Modal */}
      {isPdfModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 1050 }}
          tabIndex="-1"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow border-0">
              <div className="modal-header border-bottom py-3">
                <h5 className="modal-title fw-bold text-danger d-flex align-items-center gap-2">
                  <FileText size={20} />
                  Upload Questions &amp; Answers PDF
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setIsPdfModalOpen(false)}
                  disabled={isUploadingPdf}
                />
              </div>

              <form onSubmit={handleUploadPdf}>
                <div className="modal-body p-4">
                  <p className="text-secondary small mb-3">
                    Upload your technical Q&amp;A PDF notes. The system extracts every Question &amp; Ideal Answer pair. During interview practice, candidate answers will be <strong>strictly matched against these exact answers</strong>.
                  </p>

                  {/* File input */}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary">
                      Select PDF File <span className="text-danger">*</span>
                    </label>
                    <input
                      type="file"
                      accept=".pdf"
                      className="form-control"
                      onChange={(e) => setPdfFile(e.target.files[0])}
                      required
                      disabled={isUploadingPdf}
                    />
                  </div>

                  {/* Default Category Selection */}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary">
                      Category (Optional / Auto-Detect)
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={pdfCategory}
                      onChange={(e) => setPdfCategory(e.target.value)}
                      disabled={isUploadingPdf}
                    >
                      <option value="All">Auto-detect from PDF text</option>
                      {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Initial Question Status */}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary">
                      Question Status Tag
                    </label>
                    <select
                      className="form-select form-select-sm fw-semibold"
                      value={pdfStatus}
                      onChange={(e) => setPdfStatus(e.target.value)}
                      disabled={isUploadingPdf}
                    >
                      <option value="InterviewMaPuchay">🔥 Interview ma puchay (Interview Question)</option>
                      <option value="Regular">Regular Question</option>
                      <option value="NotPracticed">Not Practiced</option>
                    </select>
                  </div>

                  <div className="p-3 bg-light rounded border small text-muted">
                    <Sparkles size={14} className="text-primary me-1" />
                    <strong>Smart Match Guarantee:</strong> Extracted questions and ideal answers will be saved directly into the Question Bank for targeted mock interview evaluation!
                  </div>
                </div>

                <div className="modal-footer border-top py-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm px-3"
                    onClick={() => setIsPdfModalOpen(false)}
                    disabled={isUploadingPdf}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-danger btn-sm px-4 fw-semibold"
                    disabled={!pdfFile || isUploadingPdf}
                  >
                    {isUploadingPdf ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1" role="status" />
                        <span>Extracting &amp; Saving...</span>
                      </>
                    ) : (
                      'Extract &amp; Import Q&amp;A'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionsPage;
