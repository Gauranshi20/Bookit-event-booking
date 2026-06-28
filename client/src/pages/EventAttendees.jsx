import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Mail, Calendar, User, ArrowLeft, RefreshCw, AlertCircle, Users } from 'lucide-react';

const EventAttendees = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [attendees, setAttendees] = useState([]);
  const [eventTitle, setEventTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAttendees = async () => {
      try {
        const res = await API.get(`/organizer/events/${id}/attendees`);
        setAttendees(res.data.data.attendees);

        // Fetch event metadata separately (or extract from attendee context if any, but since we have an event query endpoint we can hit it)
        const eventRes = await API.get(`/events/${id}`);
        setEventTitle(eventRes.data.data.event.title);
      } catch (err) {
        console.error(err);
        setError('Failed to fetch attendee records for this event.');
      } finally {
        setLoading(false);
      }
    };

    fetchAttendees();
  }, [id]);

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-5xl">
      {/* Back link */}
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-medium mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      {/* Header */}
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-400">Roster Management</span>
        <h1 className="text-3xl font-extrabold text-slate-100 truncate mt-1">
          {eventTitle || 'Event Attendees'}
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Review bookings list and verify ticket credentials.
        </p>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mb-3" />
          <span className="text-slate-400 text-sm">Accessing database records...</span>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="glass border border-red-500/20 rounded-2xl p-6 flex items-center gap-4 text-red-400 max-w-xl mx-auto mb-10">
          <AlertCircle className="w-8 h-8 flex-shrink-0" />
          <div>
            <h4 className="font-bold">Database Error</h4>
            <p className="text-sm text-red-400/85">{error}</p>
          </div>
        </div>
      )}

      {/* Content */}
      {!loading && !error && (
        <>
          {attendees.length === 0 ? (
            <div className="text-center py-20 glass rounded-2xl">
              <Users className="w-12 h-12 text-slate-650 mx-auto mb-4" />
              <p className="text-slate-400">No bookings have been made for this event yet.</p>
              <p className="text-slate-500 text-xs mt-1">Once users confirm checkouts, they will populate here.</p>
            </div>
          ) : (
            <div className="glass rounded-2xl overflow-hidden border border-slate-800/80">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/30 text-xs font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-4 px-6">User Account</th>
                      <th className="py-4 px-6">Booking Date</th>
                      <th className="py-4 px-6">Unique Booking ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300 text-sm">
                    {attendees.map((attendee) => (
                      <tr key={attendee.bookingId} className="hover:bg-slate-900/5">
                        {/* Account Email */}
                        <td className="py-4.5 px-6 font-semibold text-slate-200">
                          <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4 text-slate-500" />
                            <span>{attendee.user.email}</span>
                          </div>
                        </td>
                        {/* Date */}
                        <td className="py-4.5 px-6 text-xs font-medium">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-slate-500" />
                            <span>{new Date(attendee.bookedAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}</span>
                          </div>
                        </td>
                        {/* Booking ID */}
                        <td className="py-4.5 px-6 font-mono text-[11px] text-slate-450 tracking-tight">
                          {attendee.bookingId}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EventAttendees;
