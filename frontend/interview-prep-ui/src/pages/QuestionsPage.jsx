import React, { useState, useEffect, useCallback } from 'react';
import { questionsApi } from '../api/questionsApi';
import QuestionCard from '../components/questions/QuestionCard';
import QuestionForm from '../components/questions/QuestionForm';
import QuestionFilters from '../components/questions/QuestionFilters';
import Loader from '../components/common/Loader';
import {
  BookOpen,
  Plus,
  Upload,
  Download,
  CheckCircle,
  AlertCircle,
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

  // Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // CSV Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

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
    setTimeout(() => setAlert(null), 4000);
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
      // Update local state smoothly
      setQuestions((prev) =>
        prev.map((q) => (q.questionId === questionId ? { ...q, practiceStatus: newStatus } : q))
      );
      showAlert('success', `Status updated to ${newStatus}`);
    } catch (err) {
      console.error('Status update failed:', err);
      showAlert('danger', 'Failed to update question status.');
    }
  };

  // CSV Import
  const handleImportCsv = async (e) => {
    e.preventDefault();
    if (!csvFile) return;

    const data = new FormData();
    data.append('file', csvFile);

    setIsImporting(true);
    try {
      const res = await questionsApi.importCsv(data);
      showAlert('success', res.message || 'Questions imported successfully!');
      setIsImportModalOpen(false);
      setCsvFile(null);
      await loadQuestions();
    } catch (err) {
      console.error('CSV import failed:', err);
      showAlert('danger', err.response?.data?.message || 'CSV import failed. Check file format.');
    } finally {
      setIsImporting(false);
    }
  };

  // Download Sample CSV
  const handleDownloadSampleCsv = () => {
    const csvContent =
      'QuestionText,Category,DifficultyLevel,QuestionType,Tags,IdealAnswer\n' +
      '"What is the difference between string and StringBuilder in C#?","CSharp","Easy","Theory","CSharp,Strings,Memory","string is immutable; StringBuilder is mutable and avoids allocations."\n' +
      '"Explain the difference between useMemo and useCallback in React.","ReactJS","Medium","Theory","React,Hooks,Performance","useMemo caches the result of a calculation; useCallback caches the function definition."\n' +
      '"What is an execution plan in SQL Server and how do you analyze it?","SQLServer","Hard","Theory","SQL,Performance,Indexes","Graphical or XML representation of query execution steps. Check for Table Scans vs Index Seeks."\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'interview_questions_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Statistics calculation
  const totalCount = questions.length;
  const practicedCount = questions.filter((q) => q.practiceStatus === 'Practiced').length;
  const needsRevisionCount = questions.filter((q) => q.practiceStatus === 'NeedsRevision').length;
  const notPracticedCount = questions.filter((q) => q.practiceStatus === 'NotPracticed').length;

  return (
    <div className="container-fluid px-4 py-4">
      {/* Alert Notification */}
      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show py-2 small`} role="alert">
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
              onClick={handleDownloadSampleCsv}
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
              title="Download CSV sample format"
            >
              <Download size={15} />
              <span>CSV Template</span>
            </button>

            <button
              onClick={() => setIsImportModalOpen(true)}
              className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
            >
              <Upload size={15} />
              <span>Import CSV</span>
            </button>

            <button
              onClick={() => {
                setEditingQuestion(null);
                setIsFormOpen(true);
              }}
              className="btn btn-primary btn-sm d-flex align-items-center gap-1 shadow-sm"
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
            <div className="p-2 px-3 rounded bg-success bg-opacity-10 border border-success-subtle d-flex justify-content-between align-items-center">
              <span className="small text-success fw-semibold">Practiced</span>
              <span className="fs-5 fw-bold text-success">{practicedCount}</span>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 px-3 rounded bg-danger bg-opacity-10 border border-danger-subtle d-flex justify-content-between align-items-center">
              <span className="small text-danger fw-semibold">Needs Revision</span>
              <span className="fs-5 fw-bold text-danger">{needsRevisionCount}</span>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 px-3 rounded bg-secondary bg-opacity-10 border border-secondary-subtle d-flex justify-content-between align-items-center">
              <span className="small text-secondary fw-semibold">Not Practiced</span>
              <span className="fs-5 fw-bold text-secondary">{notPracticedCount}</span>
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

      {/* CSV Import Modal */}
      {isImportModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}
          tabIndex="-1"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow border-0">
              <div className="modal-header border-bottom py-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <Upload size={18} />
                  Import Questions from CSV
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setIsImportModalOpen(false)}
                  disabled={isImporting}
                />
              </div>

              <form onSubmit={handleImportCsv}>
                <div className="modal-body p-4">
                  <p className="text-muted small mb-3">
                    Upload a <code>.csv</code> file containing questions. Expected columns:
                    <br />
                    <code>QuestionText,Category,DifficultyLevel,QuestionType,Tags,IdealAnswer</code>
                  </p>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary">
                      Select CSV File
                    </label>
                    <input
                      type="file"
                      accept=".csv"
                      className="form-control"
                      onChange={(e) => setCsvFile(e.target.files[0])}
                      required
                      disabled={isImporting}
                    />
                  </div>

                  <div className="p-3 bg-light rounded border small text-secondary">
                    <strong>Tip:</strong> Click &quot;CSV Template&quot; on the main page to download a pre-formatted template with sample questions.
                  </div>
                </div>

                <div className="modal-footer border-top py-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setIsImportModalOpen(false)}
                    disabled={isImporting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm px-3"
                    disabled={!csvFile || isImporting}
                  >
                    {isImporting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1" role="status" />
                        <span>Importing...</span>
                      </>
                    ) : (
                      'Upload & Import'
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
