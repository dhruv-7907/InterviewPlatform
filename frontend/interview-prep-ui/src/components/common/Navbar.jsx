import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Mic, BarChart2, BookOpen, Clock, LogOut, User } from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => (location.pathname === path ? 'active fw-bold text-primary' : 'text-secondary');

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom shadow-sm px-4 py-2 sticky-top">
      <div className="container-fluid">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold text-primary" to="/interview">
          <div className="bg-primary text-white p-2 rounded-circle d-flex align-items-center justify-center">
            <Mic size={20} />
          </div>
          <span>InterviewPrep AI</span>
        </Link>

        {isAuthenticated && (
          <>
            <div className="navbar-nav me-auto mb-2 mb-lg-0 d-flex flex-row gap-4 ms-4">
              <Link className={`nav-link d-flex align-items-center gap-1 ${isActive('/interview')}`} to="/interview">
                <Mic size={18} />
                <span>Voice Interview</span>
              </Link>
              <Link className={`nav-link d-flex align-items-center gap-1 ${isActive('/questions')}`} to="/questions">
                <BookOpen size={18} />
                <span>Question Bank</span>
              </Link>
              <Link className={`nav-link d-flex align-items-center gap-1 ${isActive('/dashboard')}`} to="/dashboard">
                <BarChart2 size={18} />
                <span>Dashboard</span>
              </Link>
              <Link className={`nav-link d-flex align-items-center gap-1 ${isActive('/history')}`} to="/history">
                <Clock size={18} />
                <span>History</span>
              </Link>
            </div>

            <div className="d-flex align-items-center gap-3">
              <div className="d-flex align-items-center gap-2 px-3 py-1 bg-light rounded-pill border">
                <User size={16} className="text-secondary" />
                <span className="fw-semibold small">{user?.username || 'Candidate'}</span>
              </div>
              <button onClick={handleLogout} className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1">
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          </>
        )}
      </div>
    </nav>
  );
};
export default Navbar;
