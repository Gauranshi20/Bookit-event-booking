import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, Ticket, User, LogOut, LayoutDashboard, PlusCircle } from 'lucide-react';

const Navbar = () => {
  const { user, logout, isAuthenticated, isOrganizer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  const navLinkClass = (path) =>
    `flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
      isActive(path)
        ? 'bg-brand-600/90 text-white shadow-md shadow-brand-600/20'
        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
    }`;

  return (
    <nav className="glass sticky top-0 z-50 w-full border-b border-slate-800/80 px-4 md:px-8 py-3.5 flex items-center justify-between">
      {/* Brand Logo */}
      <Link to="/" className="flex items-center gap-2 group">
        <div className="bg-gradient-to-tr from-brand-600 to-indigo-500 p-2 rounded-xl text-white shadow-lg shadow-brand-500/10 group-hover:scale-105 transition-transform duration-200">
          <Calendar className="w-5 h-5" />
        </div>
        <span className="font-extrabold text-xl tracking-tight text-gradient-brand">
          BookIt
        </span>
      </Link>

      {/* Navigation Options */}
      <div className="flex items-center gap-2 md:gap-4">
        <Link to="/" className={navLinkClass('/')}>
          <Calendar className="w-4 h-4" />
          <span>Events</span>
        </Link>

        {isAuthenticated && (
          <>
            {!isOrganizer ? (
              <Link to="/my-bookings" className={navLinkClass('/my-bookings')}>
                <Ticket className="w-4 h-4" />
                <span>My Bookings</span>
              </Link>
            ) : (
              <>
                <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>
                <Link to="/create-event" className={navLinkClass('/create-event')}>
                  <PlusCircle className="w-4 h-4" />
                  <span>Create</span>
                </Link>
              </>
            )}
          </>
        )}
      </div>

      {/* Session Controls */}
      <div className="flex items-center gap-3">
        {isAuthenticated ? (
          <div className="flex items-center gap-3">
            <div className="hidden md:flex flex-col items-end text-right">
              <span className="text-sm font-semibold text-slate-200 max-w-[140px] truncate">
                {user.email}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400">
                {user.role}
              </span>
            </div>
            <div className="bg-slate-800 border border-slate-700/60 p-2 rounded-lg text-slate-300 md:hidden flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-red-950/40 hover:text-red-400 border border-slate-700/50 hover:border-red-900/40 text-slate-300 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="px-3.5 py-1.5 text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="px-4 py-1.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white text-sm font-semibold rounded-lg shadow-lg shadow-brand-500/10 hover:shadow-brand-500/25 transition-all duration-200"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
