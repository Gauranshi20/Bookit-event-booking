import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import { MapPin, Calendar, DollarSign, Users, AlertCircle, ArrowLeft, Ticket, CheckCircle } from 'lucide-react';

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isOrganizer } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const fetchEventDetails = async () => {
    try {
      const res = await API.get(`/events/${id}`);
      setEvent(res.data.data.event);
    } catch (err) {
      console.error(err);
      setError('Failed to load event details. The event might not exist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const handleBooking = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setBookingLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      await API.post(`/events/${id}/book`);
      setSuccessMsg('Seat reserved successfully! Your booking is confirmed.');
      // Refresh event details to reflect updated capacity
      fetchEventDetails();
      // Redirect to bookings list after a short delay
      setTimeout(() => {
        navigate('/my-bookings');
      }, 1500);
    } catch (err) {
      console.error(err);
      if (err.response && err.response.status === 409) {
        setError(err.response.data.message || 'Sold Out');
      } else {
        setError(err.response?.data?.message || 'Booking failed. You may have already booked this event.');
      }
    } finally {
      setBookingLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-slate-400 text-sm">Fetching event details...</p>
      </div>
    );
  }

  if (error && !event) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-xl text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Event Not Found</h2>
        <p className="text-slate-400 mb-6">{error}</p>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
        >
          Back to Events
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-4xl">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-medium mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Main card wrapper */}
      <div className="glass rounded-3xl overflow-hidden shadow-2xl">
        {/* Banner with Title and Date */}
        <div className="bg-gradient-to-r from-brand-950 via-slate-900 to-indigo-950 p-6 md:p-8 border-b border-slate-800/80 relative">
          <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-brand-500/10 blur-2xl pointer-events-none"></div>
          <div className="flex justify-between items-start gap-4 flex-wrap mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-400 bg-brand-500/15 px-3 py-1 rounded-lg">
              Live Reservation Pool
            </span>
            <span className="text-md font-extrabold text-emerald-400 bg-emerald-950/20 border border-emerald-900/30 px-3.5 py-1 rounded-lg flex items-center">
              <DollarSign className="w-4 h-4 -mr-0.5" />
              {event.price === 0 ? 'Free Entry' : `${event.price.toFixed(2)}`}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-100 tracking-tight leading-tight mb-2">
            {event.title}
          </h1>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Calendar className="w-4 h-4 text-brand-400" />
            <span>{formatDate(event.dateTime)}</span>
          </div>
        </div>

        {/* Content Details */}
        <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left panel: Info */}
          <div className="md:col-span-7 space-y-6">
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                About the Event
              </h3>
              <p className="text-slate-300 leading-relaxed text-sm md:text-md whitespace-pre-line">
                {event.description || 'No description provided.'}
              </p>
            </div>

            <div className="border-t border-slate-800/80 pt-6 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-slate-500 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Venue Location</h4>
                  <p className="text-slate-300 text-sm mt-0.5">{event.venue}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right panel: Ticket pool and Actions */}
          <div className="md:col-span-5 bg-slate-900/40 border border-slate-800/60 p-6 rounded-2xl flex flex-col justify-between">
            <div className="space-y-6">
              {/* Capacity Status */}
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Ticket Pool Capacity
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-end">
                    <span className="text-sm text-slate-400">Total Capacity</span>
                    <span className="text-sm font-semibold text-slate-200">{event.capacity} seats</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <span className="text-sm text-slate-400">Booked Seats</span>
                    <span className="text-sm font-semibold text-slate-200">{event.bookingsSold} sold</span>
                  </div>
                  <div className="border-t border-slate-800 pt-3 flex justify-between items-end">
                    <span className="text-sm font-medium text-slate-300">Available Slots</span>
                    {event.isSoldOut ? (
                      <span className="text-sm font-bold text-red-400 uppercase">Sold Out</span>
                    ) : (
                      <span className="text-md font-bold text-emerald-400">{event.seatsRemaining} seats left</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Success / Error notification */}
              {successMsg && (
                <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-xl p-3 flex items-start gap-2.5 text-emerald-400 text-xs">
                  <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}
              {error && (
                <div className="bg-red-950/20 border border-red-900/30 rounded-xl p-3 flex items-start gap-2.5 text-red-400 text-xs">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="mt-8">
              {isOrganizer ? (
                <div className="text-center p-3 border border-dashed border-slate-700/60 rounded-xl text-xs text-slate-400">
                  You are hosting this event. Manage attendees from your dashboard.
                </div>
              ) : event.isSoldOut ? (
                <button
                  disabled
                  className="w-full py-3 bg-slate-800 text-slate-500 font-bold text-sm rounded-xl cursor-not-allowed border border-slate-750 flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Sold Out</span>
                </button>
              ) : (
                <button
                  onClick={handleBooking}
                  disabled={bookingLoading}
                  className="w-full py-3 bg-brand-650 hover:bg-brand-600 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 text-white font-bold text-sm rounded-xl shadow-lg shadow-brand-500/10 hover:shadow-brand-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {bookingLoading ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  ) : (
                    <>
                      <Ticket className="w-4 h-4" />
                      <span>{isAuthenticated ? 'Book Ticket Now' : 'Login to Book Seat'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetail;
