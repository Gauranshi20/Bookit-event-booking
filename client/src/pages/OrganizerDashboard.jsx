import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Calendar, MapPin, Users, BarChart3, UsersRound, Plus, Edit, DollarSign, RefreshCw, AlertCircle } from 'lucide-react';

const OrganizerDashboard = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit Event state
  const [editingEvent, setEditingEvent] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', venue: '', dateTime: '', capacity: '', price: '', description: '' });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);

  const fetchOrganizerData = async () => {
    setLoading(true);
    try {
      const res = await API.get('/organizer/events');
      setEvents(res.data.data.events);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve your events dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizerData();
  }, []);

  // Compute overall stats
  const totalEvents = events.length;
  const totalSold = events.reduce((sum, e) => sum + e.bookingsSold, 0);
  const totalRevenue = events.reduce((sum, e) => sum + (e.bookingsSold * e.price), 0);

  // Trigger edit modal
  const openEditModal = (event) => {
    setEditingEvent(event);
    setEditForm({
      title: event.title,
      venue: event.venue,
      dateTime: new Date(event.dateTime).toISOString().slice(0, 16), // Format for datetime-local input
      capacity: event.capacity.toString(),
      price: event.price.toString(),
      description: event.description || '',
    });
    setEditError(null);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError(null);

    try {
      await API.patch(`/organizer/events/${editingEvent.id}`, {
        ...editForm,
        capacity: parseInt(editForm.capacity, 10),
        price: parseFloat(editForm.price),
        dateTime: new Date(editForm.dateTime).toISOString(),
      });
      
      // Close modal and refresh list
      setEditingEvent(null);
      fetchOrganizerData();
    } catch (err) {
      console.error(err);
      setEditError(err.response?.data?.message || 'Failed to update event metadata.');
    } finally {
      setEditLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gradient">
            Organizer Portal
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Host live events, review attendee rosters, and track conversions.
          </p>
        </div>
        <button
          onClick={() => navigate('/create-event')}
          className="flex items-center justify-center gap-1.5 px-4.5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-brand-500/10 hover:shadow-brand-500/25 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Host New Event</span>
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mb-3" />
          <span className="text-slate-400 text-sm">Aggregating portal metrics...</span>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="glass border border-red-500/20 rounded-2xl p-6 flex items-center gap-4 text-red-400 max-w-xl mx-auto mb-10">
          <AlertCircle className="w-8 h-8 flex-shrink-0" />
          <div>
            <h4 className="font-bold">Portal Error</h4>
            <p className="text-sm text-red-400/85">{error}</p>
          </div>
        </div>
      )}

      {/* Dashboard Content */}
      {!loading && !error && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {/* Total Events */}
            <div className="glass rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-6 right-6 p-3 bg-brand-500/10 text-brand-400 rounded-xl">
                <Calendar className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Events</span>
              <h2 className="text-3xl font-extrabold text-slate-100 mt-2">{totalEvents}</h2>
              <p className="text-slate-500 text-xs mt-1">Hosting live reservation lists</p>
            </div>

            {/* Total Sold */}
            <div className="glass rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-6 right-6 p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <UsersRound className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tickets Booked</span>
              <h2 className="text-3xl font-extrabold text-slate-100 mt-2">{totalSold}</h2>
              <p className="text-slate-500 text-xs mt-1">Confirmed user reservations</p>
            </div>

            {/* Total Revenue */}
            <div className="glass rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-6 right-6 p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <DollarSign className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Estimated Revenue</span>
              <h2 className="text-3xl font-extrabold text-slate-100 mt-2">${totalRevenue.toFixed(2)}</h2>
              <p className="text-slate-500 text-xs mt-1">Calculated from confirmed bookings</p>
            </div>
          </div>

          {/* Events Table / Grid */}
          <h2 className="text-xl font-bold mb-4 text-slate-200">Manage Hostings</h2>
          {events.length === 0 ? (
            <div className="text-center py-16 glass rounded-2xl">
              <p className="text-slate-400">You are not hosting any events yet.</p>
              <button
                onClick={() => navigate('/create-event')}
                className="mt-4 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Create your first event
              </button>
            </div>
          ) : (
            <div className="glass rounded-2xl overflow-hidden border border-slate-800/80">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/30 text-xs font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-4.5 px-6">Event details</th>
                      <th className="py-4.5 px-6">Date & Time</th>
                      <th className="py-4.5 px-6">Tickets sold</th>
                      <th className="py-4.5 px-6">Price</th>
                      <th className="py-4.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300 text-sm">
                    {events.map((event) => (
                      <tr key={event.id} className="hover:bg-slate-900/10 transition-colors">
                        {/* Title & Venue */}
                        <td className="py-4 px-6">
                          <div>
                            <span className="font-bold text-slate-100 block">{event.title}</span>
                            <span className="text-slate-500 text-xs flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3.5 h-3.5" /> {event.venue}
                            </span>
                          </div>
                        </td>
                        {/* Date */}
                        <td className="py-4 px-6 text-xs font-medium">
                          {new Date(event.dateTime).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        {/* Bookings Sold / Capacity */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-200">{event.bookingsSold}</span>
                            <span className="text-slate-500">/</span>
                            <span className="text-slate-400">{event.capacity}</span>
                            {event.bookingsSold >= event.capacity && (
                              <span className="text-[9px] font-extrabold uppercase text-red-400 bg-red-950/20 border border-red-900/20 px-1.5 py-0.5 rounded">
                                Sold Out
                              </span>
                            )}
                          </div>
                        </td>
                        {/* Price */}
                        <td className="py-4 px-6 font-semibold text-slate-200">
                          {event.price === 0 ? 'Free' : `$${event.price.toFixed(2)}`}
                        </td>
                        {/* Actions */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditModal(event)}
                              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors cursor-pointer"
                              title="Edit Event"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => navigate(`/organizer/events/${event.id}/attendees`)}
                              className="px-2.5 py-2 bg-slate-800 hover:bg-brand-950/30 hover:text-brand-400 border border-transparent hover:border-brand-900/30 text-slate-300 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                            >
                              Attendees
                            </button>
                            <button
                              onClick={() => navigate(`/organizer/events/${event.id}/analytics`)}
                              className="px-2.5 py-2 bg-slate-800 hover:bg-indigo-950/30 hover:text-indigo-400 border border-transparent hover:border-indigo-900/30 text-slate-300 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1"
                            >
                              <BarChart3 className="w-3.5 h-3.5" />
                              <span>Analytics</span>
                            </button>
                          </div>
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

      {/* Edit Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass w-full max-w-xl rounded-2xl p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-slate-100 mb-2">Edit Event Metadata</h2>
            <p className="text-slate-400 text-xs mb-6">
              Update details for "{editingEvent.title}". Note: capacity cannot fall below tickets already booked ({editingEvent.bookingsSold}).
            </p>

            {editError && (
              <div className="bg-red-950/20 border border-red-900/30 rounded-xl p-3.5 mb-6 flex items-start gap-2.5 text-red-400 text-xs">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Title */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Event Title</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                    required
                  />
                </div>

                {/* Location */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Venue Location</label>
                  <input
                    type="text"
                    value={editForm.venue}
                    onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                    required
                  />
                </div>

                {/* DateTime */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Date & Time</label>
                  <input
                    type="datetime-local"
                    value={editForm.dateTime}
                    onChange={(e) => setEditForm({ ...editForm, dateTime: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                    required
                  />
                </div>

                {/* Capacity */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Capacity</label>
                  <input
                    type="number"
                    value={editForm.capacity}
                    onChange={(e) => setEditForm({ ...editForm, capacity: e.target.value })}
                    min={editingEvent.bookingsSold}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                    required
                  />
                </div>

                {/* Price */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Ticket Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    min="0"
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                    required
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Event Description</label>
                <textarea
                  rows="3"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="px-4.5 py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {editLoading ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizerDashboard;
