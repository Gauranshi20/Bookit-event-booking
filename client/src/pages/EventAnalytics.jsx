import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { BarChart3, Eye, ShieldAlert, Sparkles, ArrowLeft, RefreshCw, AlertCircle, TrendingUp, CheckCircle, MousePointerClick } from 'lucide-react';

const EventAnalytics = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await API.get(`/organizer/events/${id}/analytics`);
        setAnalytics(res.data.data);
      } catch (err) {
        console.error(err);
        setError('Failed to load conversion metrics for this event.');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mb-3" />
        <p className="text-slate-400 text-sm">Compiling historical log data...</p>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-xl text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Metrics Unavailable</h2>
        <p className="text-slate-400 mb-6">{error}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const { metrics, eventTitle } = analytics;

  // Convert percentages strings (e.g. "50%") to numbers for progress bars
  const viewToBookingVal = parseFloat(metrics.viewToBookingConversionRate);
  const checkoutSuccessVal = parseFloat(metrics.checkoutSuccessRate);

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-5xl">
      {/* Back button */}
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-medium mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      {/* Header */}
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-400">Analytics Insights</span>
        <h1 className="text-3xl font-extrabold text-slate-100 truncate mt-1">
          {eventTitle}
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          View-to-Booking funnel performance and conversion drop-offs.
        </p>
      </div>

      {/* Grid of Key Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
        {/* Total Views */}
        <div className="glass rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-5 right-5 p-2.5 bg-brand-500/10 text-brand-450 rounded-lg">
            <Eye className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Views</span>
          <h2 className="text-3xl font-extrabold text-slate-100 mt-2">{metrics.totalViews}</h2>
          <p className="text-[10px] text-slate-500 mt-1">Logged by event detail hits</p>
        </div>

        {/* Bookings Started */}
        <div className="glass rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-5 right-5 p-2.5 bg-indigo-500/10 text-indigo-400 rounded-lg">
            <MousePointerClick className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bookings Started</span>
          <h2 className="text-3xl font-extrabold text-slate-100 mt-2">{metrics.bookingsStarted}</h2>
          <p className="text-[10px] text-slate-500 mt-1">Checkout process initiated</p>
        </div>

        {/* Bookings Confirmed */}
        <div className="glass rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-5 right-5 p-2.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <CheckCircle className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bookings Confirmed</span>
          <h2 className="text-3xl font-extrabold text-slate-100 mt-2">{metrics.bookingsConfirmed}</h2>
          <p className="text-[10px] text-slate-500 mt-1">Completed seat reservations</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Graphical Conversion Funnel */}
        <div className="glass rounded-3xl p-6 md:p-8 flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-slate-200 mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-400" />
              <span>Conversion Funnel</span>
            </h3>

            {/* Funnel Graphic */}
            <div className="space-y-6">
              {/* Funnel Step 1: Views */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-350">1. Total Event Views</span>
                  <span className="text-slate-100">{metrics.totalViews} (100%)</span>
                </div>
                <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>

              {/* Funnel Step 2: Started */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-350">2. Bookings Initiated</span>
                  <span className="text-slate-100">
                    {metrics.bookingsStarted} ({metrics.totalViews > 0 ? Math.round((metrics.bookingsStarted / metrics.totalViews) * 100) : 0}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${metrics.totalViews > 0 ? (metrics.bookingsStarted / metrics.totalViews) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              {/* Funnel Step 3: Confirmed */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-350">3. Bookings Confirmed</span>
                  <span className="text-slate-100">
                    {metrics.bookingsConfirmed} ({metrics.totalViews > 0 ? Math.round((metrics.bookingsConfirmed / metrics.totalViews) * 100) : 0}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${metrics.totalViews > 0 ? (metrics.bookingsConfirmed / metrics.totalViews) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 mt-6 text-xs text-slate-500 flex items-center gap-1">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>Refreshes dynamically based on raw append-only activity audits.</span>
          </div>
        </div>

        {/* Funnel Metrics & Conversion Rates */}
        <div className="glass rounded-3xl p-6 md:p-8 flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-slate-200 mb-6 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              <span>Conversion Ratios</span>
            </h3>

            <div className="space-y-6">
              {/* Ratio 1: View -> Book */}
              <div className="p-4 bg-slate-900/40 border border-slate-800/60 rounded-xl">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      View-to-Booking Ratio
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Total confirmed bookings relative to page views.
                    </p>
                  </div>
                  <span className="text-2xl font-extrabold text-emerald-400">{metrics.viewToBookingConversionRate}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.min(100, viewToBookingRate)}%` }}
                  ></div>
                </div>
              </div>

              {/* Ratio 2: Checkout success */}
              <div className="p-4 bg-slate-900/40 border border-slate-800/60 rounded-xl">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Checkout Success Rate
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Completed bookings relative to started processes.
                    </p>
                  </div>
                  <span className="text-2xl font-extrabold text-indigo-400">{metrics.checkoutSuccessRate}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${Math.min(100, checkoutSuccessVal)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/20 border border-slate-800 rounded-xl p-4 mt-6 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldAlert className="w-5 h-5 text-brand-500 flex-shrink-0" />
            <span>
              A low checkout success rate indicates users started the booking modal but did not complete the transaction (possible dropouts or sold out race condition errors).
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventAnalytics;
