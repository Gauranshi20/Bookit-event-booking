import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import { ProtectedRoute, RoleProtectedRoute } from './components/ProtectedRoute';

// Pages
import BrowseEvents from './pages/BrowseEvents';
import EventDetail from './pages/EventDetail';
import Login from './pages/Login';
import Signup from './pages/Signup';
import MyBookings from './pages/MyBookings';

// Organizer Pages
import OrganizerDashboard from './pages/OrganizerDashboard';
import CreateEvent from './pages/CreateEvent';
import EventAttendees from './pages/EventAttendees';
import EventAnalytics from './pages/EventAnalytics';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
          <Navbar />
          
          <main className="flex-1 w-full">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<BrowseEvents />} />
              <Route path="/events/:id" element={<EventDetail />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />

              {/* User Protected Routes */}
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute>
                    <MyBookings />
                  </ProtectedRoute>
                }
              />

              {/* Organizer Protected Routes */}
              <Route
                path="/dashboard"
                element={
                  <RoleProtectedRoute allowedRoles={['ORGANIZER']}>
                    <OrganizerDashboard />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/create-event"
                element={
                  <RoleProtectedRoute allowedRoles={['ORGANIZER']}>
                    <CreateEvent />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/organizer/events/:id/attendees"
                element={
                  <RoleProtectedRoute allowedRoles={['ORGANIZER']}>
                    <EventAttendees />
                  </RoleProtectedRoute>
                }
              />
              <Route
                path="/organizer/events/:id/analytics"
                element={
                  <RoleProtectedRoute allowedRoles={['ORGANIZER']}>
                    <EventAnalytics />
                  </RoleProtectedRoute>
                }
              />

              {/* Fallback Catch-all: Redirect to Events */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          
          <footer className="border-t border-slate-900/60 py-6 text-center text-xs text-slate-500">
            &copy; {new Date().getFullYear()} BookIt Inc. All rights reserved.
          </footer>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
