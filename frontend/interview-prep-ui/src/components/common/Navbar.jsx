import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Mic, BarChart3, BookOpen, History, LogOut, User, ChevronDown } from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const isActive = (path) => (location.pathname === path ? 'ip-nav-link active' : 'ip-nav-link');

  return (
    <nav
      className="bg-white sticky-top"
      style={{
        minHeight: '56px',
        borderBottom: '1px solid #e2e8f0',
      }}
    >
      <div
        className="d-flex align-items-center justify-content-between mx-auto"
        style={{ maxWidth: '1180px', height: '56px', padding: '0 24px' }}
      >
        <Link
          className="d-flex align-items-center gap-2 text-decoration-none"
          to="/interview"
          style={{ fontSize: '17px', fontWeight: 700, color: '#2563eb' }}
        >
          <div
            className="d-flex align-items-center justify-content-center text-white rounded-circle"
            style={{ width: '32px', height: '32px', backgroundColor: '#2563eb' }}
          >
            <Mic size={17} strokeWidth={2} />
          </div>
          <span>InterviewPrep AI</span>
        </Link>

        {isAuthenticated && (
          <>
            <div className="d-flex align-items-center gap-1 gap-md-2">
              <Link className={`d-flex align-items-center gap-2 ${isActive('/interview')}`} to="/interview">
                <Mic size={18} strokeWidth={1.75} />
                <span>Interview</span>
              </Link>
              <Link className={`d-flex align-items-center gap-2 ${isActive('/questions')}`} to="/questions">
                <BookOpen size={18} strokeWidth={1.75} />
                <span>Question Bank</span>
              </Link>
              <Link className={`d-flex align-items-center gap-2 ${isActive('/dashboard')}`} to="/dashboard">
                <BarChart3 size={18} strokeWidth={1.75} />
                <span>Dashboard</span>
              </Link>
              <Link className={`d-flex align-items-center gap-2 ${isActive('/history')}`} to="/history">
                <History size={18} strokeWidth={1.75} />
                <span>History</span>
              </Link>
            </div>

            <div className="position-relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="btn d-flex align-items-center gap-2"
                style={{
                  borderRadius: '999px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  padding: '5px 12px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#0f172a',
                }}
              >
                <User size={16} strokeWidth={1.75} className="text-secondary" />
                <span>{user?.username || 'Candidate'}</span>
                <ChevronDown size={14} className="text-secondary" />
              </button>

              {menuOpen && (
                <div
                  className="position-absolute end-0 mt-2 bg-white shadow-sm py-1"
                  style={{
                    minWidth: '148px',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    zIndex: 1050,
                  }}
                >
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn btn-link w-100 text-start text-danger text-decoration-none d-flex align-items-center gap-2 px-3 py-2"
                    style={{ fontSize: '14px', fontWeight: 500 }}
                  >
                    <LogOut size={15} strokeWidth={1.75} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </nav>
  );
};
export default Navbar;
