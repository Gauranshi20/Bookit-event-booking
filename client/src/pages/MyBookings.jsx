import { useState, useEffect } from 'react';
import API from '../services/api';
import { Calendar, MapPin, DollarSign, XCircle, RefreshCw, AlertCircle, CheckCircle, Ticket } from 'lucide-react';

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelLoadingId, setCancelLoadingId] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const fetchBookings = async () => {
    try {
      const res = await API.get('/me/bookings');
      setBookings(res.data.data.bookings);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve your bookings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking? This will immediately free up your seat.')) {
      return;
    }

    setCancelLoadingId(bookingId);
    setError(null);
    setSuccessMsg(null);

    try {
      await API.delete(`/bookings/${bookingId}`);
      setSuccessMsg('Booking cancelled successfully. Your seat has been released.');
      // Remove cancelled booking from local state
      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to cancel booking. Please try again.');
    } finally {
      setCancelLoadingId(null);
    }
  };

  const formatDate = (dateStr) => {
    const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-5xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gradient">
            My Reservations
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Review your booked events and manage active passes.
          </p>
        </div>
      </div>

      {/* Success / Error notification */}
      {successMsg && (
        <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-xl p-4 mb-6 flex items-center gap-3 text-emerald-400 text-sm max-w-xl">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="bg-red-950/20 border border-red-900/30 rounded-xl p-4 mb-6 flex items-center gap-3 text-red-400 text-sm max-w-xl">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mb-3" />
          <span className="text-slate-400 text-sm">Loading your ticket vault...</span>
        </div>
      )}

      {/* Bookings List */}
      {!loading && (
        <>
          {bookings.length === 0 ? (
            <div className="text-center py-16 glass rounded-2xl">
              <Ticket className="w-12 h-12 text-slate-650 mx-auto mb-4" />
              <p className="text-slate-400 font-medium">You don't have any bookings yet.</p>
              <p className="text-slate-500 text-xs mt-1">Head over to the home page to find upcoming events.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="glass rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-700/60 transition-colors"
                >
                  {/* Left Side: Ticket / Event info */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded">
                        Confirmed pass
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        Reserved on {new Date(booking.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="font-bold text-lg text-slate-100">
                      {booking.event.title}
                    </h3>

                    {/* Meta location and time */}
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-500" />
                        <span>{booking.event.venue}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span>{formatDate(booking.event.dateTime)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                        <DollarSign className="w-3.5 h-3.5 -mr-0.5" />
                        <span>{booking.event.price === 0 ? 'Free Entry' : booking.event.price.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Cancellation Trigger */}
                  <div className="flex-shrink-0">
                    <button
                      onClick={() => handleCancelBooking(booking.id)}
                      disabled={cancelLoadingId === booking.id}
                      className="w-full md:w-auto px-4 py-2 bg-slate-900 hover:bg-red-950/20 hover:text-red-400 border border-slate-800 hover:border-red-900/30 text-slate-400 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      {cancelLoadingId === booking.id ? (
                        <span className="w-3.5 h-3.5 border-2 border-slate-500 border-t-transparent rounded-full animate-spin"></span>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel Ticket</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MyBookings;
