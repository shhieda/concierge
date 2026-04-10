import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  MessageSquare, 
  Calendar, 
  BookOpen, 
  Settings, 
  LayoutDashboard, 
  LogOut,
  Bell,
  ChevronRight,
  Users,
  AlertCircle,
  Clock,
  TrendingUp,
  Zap,
  Activity,
  Play
} from 'lucide-react';
import { Switch } from '../components/ui/switch';
import { ScrollArea } from '../components/ui/scroll-area';
import { Button } from '../components/ui/button';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Sidebar = ({ activeTab, onTabChange }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'conversations', label: 'Conversations', icon: MessageSquare },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'knowledge-base', label: 'Knowledge Base', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-[#09090B] border-r border-zinc-800 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-violet-600 rounded-lg flex items-center justify-center">
            <MessageSquare className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-medium tracking-tight text-zinc-50 font-['Outfit']">
            Concierge AI
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'sidebar-item-active'
                  : 'text-zinc-400 hover:text-zinc-50 hover:bg-zinc-900/50'
              }`}
              data-testid={`nav-${item.id}`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
        
        {/* Client Mode Button */}
        <button
          onClick={() => navigate('/client')}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors mt-4 border border-emerald-500/20"
          data-testid="nav-client-mode"
        >
          <Play className="w-4 h-4" />
          Client Mode
        </button>
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-zinc-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-zinc-400 hover:text-zinc-50 hover:bg-zinc-900/50 transition-colors"
          data-testid="logout-button"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, trend, trendUp, color }) => (
  <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors">
    <div className="flex items-start justify-between">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      {trend && (
        <span className={`text-xs px-2 py-1 rounded-full ${trendUp ? 'badge-success' : 'badge-warning'}`}>
          {trend}
        </span>
      )}
    </div>
    <p className="text-3xl font-medium tracking-tight text-zinc-50 mt-4 font-['Outfit']">{value}</p>
    <p className="text-sm text-zinc-500 mt-1">{label}</p>
  </div>
);

const DashboardPage = () => {
  const [stats, setStats] = useState({
    total_conversations: 0,
    pending_handoffs: 0,
    upcoming_appointments: 0,
    active_conversations: 0
  });
  const [settings, setSettings] = useState({ auto_reply_enabled: true });
  const [recentConversations, setRecentConversations] = useState([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, settingsRes, convsRes, aptsRes] = await Promise.all([
          axios.get(`${API_URL}/api/dashboard/stats`, { withCredentials: true }),
          axios.get(`${API_URL}/api/settings`, { withCredentials: true }),
          axios.get(`${API_URL}/api/conversations`, { withCredentials: true }),
          axios.get(`${API_URL}/api/appointments`, { withCredentials: true })
        ]);
        setStats(statsRes.data);
        setSettings(settingsRes.data);
        setRecentConversations(convsRes.data.slice(0, 5));
        // Filter upcoming appointments
        const now = new Date();
        const upcoming = aptsRes.data
          .filter(apt => new Date(apt.scheduled_at) >= now && apt.status !== 'cancelled')
          .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
          .slice(0, 4);
        setUpcomingAppointments(upcoming);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const toggleAutoReply = async () => {
    try {
      await axios.put(
        `${API_URL}/api/settings`,
        { auto_reply_enabled: !settings.auto_reply_enabled },
        { withCredentials: true }
      );
      setSettings(prev => ({ ...prev, auto_reply_enabled: !prev.auto_reply_enabled }));
    } catch (error) {
      console.error('Error updating settings:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-pulse-soft text-zinc-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-50 font-['Outfit']">Dashboard</h1>
          <p className="text-sm text-zinc-500 mt-1">Overview of your business concierge</p>
        </div>
        <div className="flex items-center gap-3 bg-[#18181B] border border-zinc-800 rounded-lg px-4 py-2.5">
          <span className="text-sm text-zinc-400">Auto-reply</span>
          <Switch
            checked={settings.auto_reply_enabled}
            onCheckedChange={toggleAutoReply}
            data-testid="auto-reply-toggle"
          />
          <span className={`text-xs px-2 py-0.5 rounded-full ${settings.auto_reply_enabled ? 'badge-success' : 'badge-warning'}`}>
            {settings.auto_reply_enabled ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={MessageSquare}
          label="Total Conversations"
          value={stats.total_conversations}
          color="bg-violet-500/10 text-violet-400"
        />
        <StatCard
          icon={Users}
          label="Active Chats"
          value={stats.active_conversations}
          color="bg-emerald-500/10 text-emerald-400"
        />
        <StatCard
          icon={AlertCircle}
          label="Pending Handoffs"
          value={stats.pending_handoffs}
          trend={stats.pending_handoffs > 0 ? 'Needs attention' : null}
          trendUp={false}
          color="bg-amber-500/10 text-amber-400"
        />
        <StatCard
          icon={Calendar}
          label="Upcoming Appointments"
          value={stats.upcoming_appointments}
          color="bg-blue-500/10 text-blue-400"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Conversations */}
        <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-medium text-zinc-100 font-['Outfit']">Recent Conversations</h3>
            <Link
              to="#"
              onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'conversations' }))}
              className="text-xs text-violet-400 hover:text-violet-300"
            >
              View all
            </Link>
          </div>
          <ScrollArea className="h-[220px]">
            {recentConversations.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">No conversations yet</p>
            ) : (
              <div className="space-y-2">
                {recentConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`p-3 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 transition-colors cursor-pointer ${conv.needs_handoff ? 'border-l-2 border-amber-500' : ''}`}
                    onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'conversations' }))}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-zinc-200">{conv.customer_name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${conv.channel === 'whatsapp' ? 'badge-whatsapp' : 'badge-instagram'}`}>
                        {conv.channel}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1 truncate">{conv.last_message || 'No messages'}</p>
                    {conv.needs_handoff && (
                      <span className="inline-flex items-center gap-1 mt-2 text-xs text-amber-400">
                        <AlertCircle className="w-3 h-3" />
                        Needs attention
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-medium text-zinc-100 font-['Outfit']">Upcoming Appointments</h3>
            <Link
              to="#"
              onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'appointments' }))}
              className="text-xs text-violet-400 hover:text-violet-300"
            >
              View all
            </Link>
          </div>
          <ScrollArea className="h-[220px]">
            {upcomingAppointments.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">No upcoming appointments</p>
            ) : (
              <div className="space-y-2">
                {upcomingAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-3 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 transition-colors cursor-pointer"
                    onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'appointments' }))}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-zinc-200">{apt.customer_name}</span>
                      <span className="text-xs badge-success px-2 py-0.5 rounded-full">{apt.status}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-xs text-zinc-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(apt.scheduled_at), 'MMM d')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {format(new Date(apt.scheduled_at), 'h:mm a')}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">{apt.service}</p>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>

      {/* Quick Actions & System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-5">
          <h3 className="text-base font-medium text-zinc-100 mb-4 font-['Outfit']">Quick Actions</h3>
          <div className="space-y-2">
            <Link
              to="#"
              onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'conversations' }))}
              className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="w-4 h-4 text-violet-400" />
                <span className="text-sm text-zinc-300">View all conversations</span>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
            </Link>
            <Link
              to="#"
              onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'appointments' }))}
              className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-zinc-300">Manage appointments</span>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
            </Link>
            <Link
              to="#"
              onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'knowledge-base' }))}
              className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-zinc-300">Update knowledge base</span>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
            </Link>
          </div>
        </div>

        <div className="bg-[#18181B] border border-zinc-800 rounded-xl p-5">
          <h3 className="text-base font-medium text-zinc-100 mb-4 font-['Outfit']">System Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                <span className="text-sm text-zinc-400">WhatsApp Integration</span>
              </div>
              <span className="text-xs badge-success px-2 py-0.5 rounded-full">Connected (Mock)</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                <span className="text-sm text-zinc-400">Instagram Integration</span>
              </div>
              <span className="text-xs badge-success px-2 py-0.5 rounded-full">Connected (Mock)</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                <span className="text-sm text-zinc-400">AI Engine</span>
              </div>
              <span className="text-xs badge-success px-2 py-0.5 rounded-full">Active</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-400"></div>
                <span className="text-sm text-zinc-400">Google Calendar</span>
              </div>
              <span className="text-xs badge-warning px-2 py-0.5 rounded-full">Mock Mode</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    const handleTabChange = (e) => {
      setActiveTab(e.detail);
    };
    window.addEventListener('changeTab', handleTabChange);
    return () => window.removeEventListener('changeTab', handleTabChange);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="animate-pulse-soft text-zinc-500">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardPage />;
      case 'conversations':
        return <ConversationsPage />;
      case 'appointments':
        return <AppointmentsPage />;
      case 'knowledge-base':
        return <KnowledgeBasePage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B]">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="ml-64 p-8" data-testid="dashboard-main">
        {renderContent()}
      </main>
    </div>
  );
};

// Import these at the top of the file in the actual implementation
// For now, they're placeholder components
const ConversationsPage = React.lazy(() => import('./Conversations'));
const AppointmentsPage = React.lazy(() => import('./Appointments'));
const KnowledgeBasePage = React.lazy(() => import('./KnowledgeBase'));
const SettingsPage = React.lazy(() => import('./Settings'));

export default Dashboard;
