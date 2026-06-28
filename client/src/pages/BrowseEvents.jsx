import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import API from '../services/api';
import { Search, Calendar, MapPin, DollarSign, ArrowRight, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';

const BrowseEvents = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Extract parameters from URL
  const querySearch = searchParams.get('search') || '';
  const queryDate = searchParams.get('date') || '';
  const queryPage = parseInt(searchParams.get('page') || '1', 10);

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Input states (synced with params)
  const [searchInput, setSearchInput] = useState(querySearch);
  const [dateInput, setDateInput] = useState(queryDate);

  // Sync inputs when searchParams changes
  useEffect(() => {
    setSearchInput(querySearch);
    setDateInput(queryDate);
  }, [querySearch, queryDate]);

  // Fetch events on parameter updates
  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: queryPage,
        ...(querySearch && { search: querySearch }),
        ...(queryDate && { date: queryDate }),
      };

      const res = await API.get('/events', { params });
      setEvents(res.data.data.events);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve events. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [querySearch, queryDate, queryPage]);

  // Handle Search Submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const newParams = { page: '1' };
    if (searchInput.trim()) newParams.search = searchInput.trim();
    if (dateInput) newParams.date = dateInput;
    setSearchParams(newParams);
  };

  // Clear Filters
  const handleClearFilters = () => {
    setSearchInput('');
    setDateInput('');
    setSearchParams({ page: '1' });
  };

  // Pagination Controls
  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    const newParams = {};
    if (querySearch) newParams.search = querySearch;
    if (queryDate) newParams.date = queryDate;
    newParams.page = newPage.toString();
    setSearchParams(newParams);
  };

  // Format Date Helper
  const formatDate = (dateStr) => {
    const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-7xl">
      {/* Header Banner */}
      <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2 text-gradient">
            Discover Live Events
          </h1>
          <p className="text-slate-400 text-md md:text-lg">
            Secure your seat in seconds. Powered by transaction-safe booking pools.
          </p>
        </div>
      </div>

      {/* Filter Options */}
      <form onSubmit={handleSearchSubmit} className="glass rounded-2xl p-4 md:p-6 mb-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        {/* Keyword Search */}
        <div className="md:col-span-5 relative">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Search Events
          </label>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Date Filter */}
        <div className="md:col-span-4">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Filter by Date
          </label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            <input
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/60 focus:border-brand-500 rounded-xl text-slate-100 text-sm focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="md:col-span-3 flex gap-2">
          <button
            type="submit"
            className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-brand-600/10 transition-colors cursor-pointer"
          >
            Find Tickets
          </button>
          {(querySearch || queryDate) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm transition-colors cursor-pointer"
              title="Clear Filters"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20">
          <RefreshCw className="w-10 h-10 text-brand-500 animate-spin mb-4" />
          <span className="text-slate-400 text-sm">Scanning events index...</span>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="glass border border-red-500/20 rounded-2xl p-6 flex items-center gap-4 text-red-400 max-w-xl mx-auto mb-10">
          <AlertCircle className="w-8 h-8 flex-shrink-0" />
          <div>
            <h4 className="font-bold text-md">Failed to load content</h4>
            <p className="text-sm text-red-400/80">{error}</p>
          </div>
        </div>
      )}

      {/* Event Grid Listing */}
      {!loading && !error && (
        <>
          {events.length === 0 ? (
            <div className="text-center py-20 glass rounded-2xl">
              <p className="text-slate-400 mb-4">No events found matching your search criteria.</p>
              <button
                onClick={handleClearFilters}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <div
                  key={event.id}
                  onClick={() => navigate(`/events/${event.id}`)}
                  className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between cursor-pointer group"
                >
                  <div>
                    {/* Header: Date + Price */}
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-400 bg-brand-500/10 px-2.5 py-1 rounded-md">
                        {new Date(event.dateTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                      <span className="flex items-center text-md font-extrabold text-emerald-400">
                        <DollarSign className="w-4 h-4 -mr-0.5" />
                        {event.price === 0 ? 'Free' : event.price.toFixed(2)}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <h3 className="font-bold text-lg text-slate-100 group-hover:text-brand-400 transition-colors mb-2 line-clamp-1">
                      {event.title}
                    </h3>
                    <p className="text-slate-400 text-sm mb-4 line-clamp-2">
                      {event.description || 'No description provided.'}
                    </p>

                    {/* Meta info: Venue & Time */}
                    <div className="space-y-2 mb-5">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <MapPin className="w-4 h-4 text-slate-500" />
                        <span className="truncate">{event.venue}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span>{formatDate(event.dateTime)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Booking Capacities */}
                  <div className="border-t border-slate-800/80 pt-4 flex items-center justify-between">
                    <div>
                      {event.isSoldOut ? (
                        <span className="text-xs font-bold uppercase text-red-400 bg-red-950/20 border border-red-900/30 px-2.5 py-0.5 rounded-full">
                          Sold Out
                        </span>
                      ) : (
                        <span className="text-xs font-bold uppercase text-emerald-400 bg-emerald-950/20 border border-emerald-900/30 px-2.5 py-0.5 rounded-full">
                          {event.seatsRemaining} seats left
                        </span>
                      )}
                    </div>
                    <span className="flex items-center gap-1 text-xs text-brand-400 font-bold group-hover:translate-x-1 transition-transform duration-200">
                      View Tickets <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-12">
              <button
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={pagination.currentPage === 1}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 disabled:hover:bg-slate-800 rounded-lg text-sm transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Prev
              </button>
              <span className="text-slate-400 text-xs font-semibold">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={pagination.currentPage === pagination.totalPages}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 disabled:hover:bg-slate-800 rounded-lg text-sm transition-colors cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default BrowseEvents;
