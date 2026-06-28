import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Calendar, MapPin, DollarSign, Users, FileText, PlusCircle, ArrowLeft, AlertCircle } from 'lucide-react';

const CreateEvent = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    venue: '',
    dateTime: '',
    capacity: '',
    price: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.venue || !form.dateTime || form.capacity === '' || form.price === '') {
      setError('Please fill in all required fields.');
      return;
    }

    const capacityInt = parseInt(form.capacity, 10);
    const priceFloat = parseFloat(form.price);

    if (capacityInt <= 0) {
      setError('Capacity must be a positive integer.');
      return;
    }

    if (priceFloat < 0) {
      setError('Price cannot be negative.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await API.post('/organizer/events', {
        ...form,
        capacity: capacityInt,
        price: priceFloat,
        dateTime: new Date(form.dateTime).toISOString(),
      });
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to create event. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-2xl">
      {/* Back link */}
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-medium mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      {/* Main card */}
      <div className="glass rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-brand-500/10 blur-3xl pointer-events-none"></div>

        <div className="mb-8">
          <h2 className="text-3xl font-extrabold text-gradient">Host New Event</h2>
          <p className="text-slate-400 text-sm mt-1">Publish an event and configure reservation capacities.</p>
        </div>

        {error && (
          <div className="bg-red-950/20 border border-red-900/30 rounded-xl p-3.5 mb-6 flex items-start gap-2.5 text-red-400 text-xs">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Event Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Full-Stack Networking Night"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Event Description
            </label>
            <div className="relative">
              <textarea
                rows="4"
                placeholder="Give details about your event, activities, speakers, and schedule..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors resize-y"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Location */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Venue / Location <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="e.g. Conference Center B"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>

            {/* Date & Time */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Date & Time <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500 pointer-events-none" />
                <input
                  type="datetime-local"
                  value={form.dateTime}
                  onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>

            {/* Capacity */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Max Capacity <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="number"
                  placeholder="e.g. 50"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  min="1"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>

            {/* Price */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Ticket Price ($) <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00 (for Free)"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  min="0"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-lg shadow-brand-650/15 transition-all flex items-center justify-center gap-2 cursor-pointer mt-6"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : (
              <>
                <PlusCircle className="w-4.5 h-4.5" />
                <span>Publish Event</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateEvent;
