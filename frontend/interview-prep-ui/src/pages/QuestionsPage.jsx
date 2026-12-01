import React, { useState, useEffect, useCallback } from 'react';
import { questionsApi } from '../api/questionsApi';
import QuestionCard from '../components/questions/QuestionCard';
import QuestionForm from '../components/questions/QuestionForm';
import QuestionFilters, { CATEGORIES } from '../components/questions/QuestionFilters';
import Loader from '../components/common/Loader';
import {
  BookOpen,
  Plus,
  FileText,
  Sparkles,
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
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadQuestions();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadQuestions]);

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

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
    <div className="container-fluid px-4 py-4">
      {/* Alert Notification */}
      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show py-2 small shadow-sm`} role="alert">
          {alert.message}
          <button type="button" className="btn-close" onClick={() => setAlert(null)} />
        </div>
      )}

      {/* Header Bar */}
      <div className="card shadow-sm border-0 p-4 bg-white mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h4 className="fw-bold mb-1 text-primary d-flex align-items-center gap-2">
              <BookOpen size={24} />
              Interview Question Bank
            </h4>
            <p className="text-secondary small mb-0">
              Curate and master your full-stack C#, ASP.NET Core, SQL Server, and React question bank.
            </p>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1 fw-semibold shadow-sm"
              title="Upload PDF with Questions and Answers"
            >
              <FileText size={16} />
              <span>Upload Q&amp;A PDF</span>
            </button>

            <button
              onClick={() => {
                setEditingQuestion(null);
                setIsFormOpen(true);
              }}
              className="btn btn-primary btn-sm d-flex align-items-center gap-1 shadow-sm px-3 fw-semibold"
            >
              <Plus size={16} />
              <span>Add Question</span>
            </button>
          </div>
        </div>

        {/* Statistics Metric Row */}
        <div className="row g-2 mt-3 pt-3 border-top">
          <div className="col-6 col-md-3">
            <div className="p-2 px-3 rounded bg-light border d-flex justify-content-between align-items-center">
              <span className="small text-secondary fw-semibold">Total Questions</span>
              <span className="fs-5 fw-bold text-dark">{totalCount}</span>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 px-3 rounded bg-warning bg-opacity-10 border border-warning-subtle d-flex justify-content-between align-items-center">
              <span className="small text-warning-emphasis fw-semibold">🔥 Interview ma puchay</span>
              <span className="fs-5 fw-bold text-warning-emphasis">{interviewCount}</span>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 px-3 rounded bg-info bg-opacity-10 border border-info-subtle d-flex justify-content-between align-items-center">
              <span className="small text-primary fw-semibold">Regular Questions</span>
              <span className="fs-5 fw-bold text-primary">{regularCount}</span>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 px-3 rounded bg-success bg-opacity-10 border border-success-subtle d-flex justify-content-between align-items-center">
              <span className="small text-success fw-semibold">Practiced</span>
              <span className="fs-5 fw-bold text-success">{practicedCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <QuestionFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      {/* Question List */}
      {loading ? (
        <Loader message="Loading questions..." />
      ) : questions.length === 0 ? (
        <div className="card shadow-sm border-0 p-5 bg-white text-center">
          <FileText size={48} className="text-secondary opacity-50 mx-auto mb-2" />
          <h5 className="fw-bold text-dark">No questions match your filters</h5>
          <p className="text-secondary small">
            Try adjusting your search criteria, category, or clear all filters.
          </p>
          <div>
            <button onClick={handleResetFilters} className="btn btn-outline-primary btn-sm">
              Clear All Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {questions.map((q) => (
            <div key={q.questionId} className="col-12 col-md-6 col-xl-4">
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
