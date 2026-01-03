
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Appointment, 
  AppointmentStatus, 
  QueueStats, 
  AIInsights 
} from './types';
import { 
  calculateAverageDuration, 
  formatTime, 
  getPredictedWaitTimeForIndex 
} from './utils/timeUtils';
import { getAIQueueInsights } from './services/geminiService';
import { StatsCards } from './components/StatsCards';
import { 
  Plus, 
  Clock, 
  Play, 
  CheckCircle, 
  XCircle, 
  Bell, 
  ChevronRight,
  BrainCircuit,
  CalendarDays,
  Users,
  Zap,
  RefreshCw,
  UserX,
  History,
  AlertTriangle,
  LayoutDashboard,
  Monitor,
  Smartphone,
  Check,
  UserPlus,
  ArrowLeft,
  Ticket,
  Lock,
  Unlock,
  LogOut
} from 'lucide-react';

const ADMIN_PASSWORD = "admin"; // Simple password for demonstration

const App: React.FC = () => {
  // Authentication & View State
  const [viewMode, setViewMode] = useState<'admin' | 'public' | 'patient'>('public');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState(false);

  const [patientPortalStep, setPatientPortalStep] = useState<'home' | 'book' | 'my-status'>('home');
  const [myToken, setMyToken] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [history, setHistory] = useState<Appointment[]>([]);
  const [insights, setInsights] = useState<AIInsights | null>(null);
  const [modalMode, setModalMode] = useState<'add' | 'reschedule' | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newInsurance, setNewInsurance] = useState('');
  const [newReason, setNewReason] = useState('Routine Checkup');
  const [rescheduleMinutes, setRescheduleMinutes] = useState(30);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Stats derivation
  const stats = useMemo<QueueStats>(() => {
    const avg = calculateAverageDuration(history);
    const pendingCount = appointments.filter(a => a.status === AppointmentStatus.PENDING).length;
    return {
      averageDuration: avg,
      totalCompleted: history.length,
      currentWaitTime: getPredictedWaitTimeForIndex(pendingCount, appointments, avg),
      efficiencyScore: '92%'
    };
  }, [appointments, history]);

  // Alert System Logic
  useEffect(() => {
    appointments.forEach(app => {
      if (app.status === AppointmentStatus.PENDING && !app.notified) {
        const diff = app.predictedStartTime.getTime() - currentTime.getTime();
        const minutesLeft = diff / 60000;
        
        if (minutesLeft > 0 && minutesLeft <= 15) {
          if (viewMode === 'admin' && isAdminAuthenticated) {
            console.log(`Reminder: ${app.patientName} (Token ${app.tokenNumber}) starts in ${Math.round(minutesLeft)} minutes!`);
          }
          setAppointments(prev => 
            prev.map(a => a.id === app.id ? { ...a, notified: true } : a)
          );
        }
      }
    });
  }, [currentTime, appointments, viewMode, isAdminAuthenticated]);

  // AI Insights Fetching
  const updateInsights = useCallback(async () => {
    const data = await getAIQueueInsights(appointments, history);
    setInsights(data);
  }, [appointments, history]);

  useEffect(() => {
    updateInsights();
    const interval = setInterval(updateInsights, 300000);
    return () => clearInterval(interval);
  }, [updateInsights]);

  // Handlers
  const openAddModal = () => {
    setModalMode('add');
    resetForm();
  };

  const resetForm = () => {
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setNewInsurance('');
    setNewReason('Routine Checkup');
  };

  const openRescheduleModal = (id: string) => {
    setModalMode('reschedule');
    setTargetId(id);
    setRescheduleMinutes(30);
  };

  const generateToken = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const randChar = chars.charAt(Math.floor(Math.random() * chars.length));
    const randNum = Math.floor(100 + Math.random() * 900);
    return `${randChar}-${randNum}`;
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitBooking();
    setModalMode(null);
    setTargetId(null);
  };

  const submitBooking = () => {
    const avg = calculateAverageDuration(history);
    const pendingQueue = appointments.filter(a => 
      a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.IN_PROGRESS
    );

    const waitTime = getPredictedWaitTimeForIndex(pendingQueue.length, appointments, avg);
    const token = generateToken();
    
    const newApp: Appointment = {
      id: Math.random().toString(36).substr(2, 9),
      tokenNumber: token,
      patientName: newName || 'Anonymous',
      phone: newPhone,
      email: newEmail,
      insuranceDetails: newInsurance,
      reason: newReason,
      scheduledTime: new Date(currentTime.getTime() + 30 * 60000),
      predictedStartTime: new Date(currentTime.getTime() + waitTime * 60000),
      status: AppointmentStatus.PENDING,
      notified: false
    };
    
    setAppointments(prev => [...prev, newApp]);
    return token;
  };

  const handlePatientSelfBook = (e: React.FormEvent) => {
    e.preventDefault();
    const token = submitBooking();
    setMyToken(token);
    setPatientPortalStep('my-status');
  };

  const startAppointment = (id: string) => {
    setAppointments(prev => prev.map(a => 
      a.id === id ? { ...a, status: AppointmentStatus.IN_PROGRESS, actualStartTime: new Date() } : a
    ));
  };

  const completeAppointment = (id: string) => {
    const app = appointments.find(a => a.id === id);
    if (!app || !app.actualStartTime) return;

    const endTime = new Date();
    const duration = Math.round((endTime.getTime() - app.actualStartTime.getTime()) / 60000);

    const completedApp = { 
      ...app, 
      status: AppointmentStatus.COMPLETED, 
      actualEndTime: endTime, 
      durationMinutes: duration 
    };

    setHistory(prev => [completedApp, ...prev]);
    setAppointments(prev => prev.filter(a => a.id !== id));
  };

  const markNoShow = (id: string) => {
    const app = appointments.find(a => a.id === id);
    if (!app) return;

    const noShowApp = { 
      ...app, 
      status: AppointmentStatus.NO_SHOW, 
      actualEndTime: new Date(), 
      durationMinutes: 0 
    };

    setHistory(prev => [noShowApp, ...prev]);
    setAppointments(prev => prev.filter(a => a.id !== id));
  };

  const cancelAppointment = (id: string) => {
    setAppointments(prev => prev.filter(a => a.id !== id));
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAdminAuthenticated(true);
      setLoginError(false);
      setPasswordInput('');
    } else {
      setLoginError(true);
      setTimeout(() => setLoginError(false), 500);
    }
  };

  const handleAdminSignOut = () => {
    setIsAdminAuthenticated(false);
    setViewMode('public');
  };

  // --- Views ---

  // Admin Login Screen
  if (viewMode === 'admin' && !isAdminAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-inter">
        <div className={`bg-white rounded-[3rem] p-10 w-full max-w-md shadow-2xl transition-transform ${loginError ? 'animate-bounce' : ''}`}>
          <div className="flex flex-col items-center text-center mb-8">
            <div className="bg-indigo-100 p-4 rounded-3xl text-indigo-600 mb-4">
              <Lock size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Staff Access Only</h2>
            <p className="text-slate-500 text-sm mt-2 font-medium">Please enter the admin password to continue.</p>
          </div>
          
          <form onSubmit={handleAdminLogin} className="space-y-6">
            <div>
              <input 
                autoFocus
                type="password" 
                value={passwordInput}
                onChange={e => setPasswordInput(e.target.value)}
                placeholder="Password"
                className={`w-full bg-slate-50 border-2 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-indigo-100 outline-none font-bold text-center transition-all ${loginError ? 'border-red-400' : 'border-slate-100'}`}
              />
              {loginError && <p className="text-red-500 text-[10px] font-black uppercase tracking-widest text-center mt-3">Incorrect Password</p>}
            </div>

            <button 
              type="submit"
              className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 flex items-center justify-center"
            >
              <Unlock size={22} className="mr-2" />
              Unlock Dashboard
            </button>
            
            <button 
              type="button"
              onClick={() => setViewMode('public')}
              className="w-full text-slate-400 py-2 rounded-2xl font-bold text-sm hover:text-slate-600 transition-colors"
            >
              Cancel
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'public') {
    const currentlyServing = appointments.find(a => a.status === AppointmentStatus.IN_PROGRESS);
    const upNext = appointments.filter(a => a.status === AppointmentStatus.PENDING).slice(0, 5);

    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 font-inter">
        <div className="max-w-6xl mx-auto">
          <header className="flex justify-between items-center mb-12">
            <div>
              <h1 className="text-4xl font-black tracking-tighter text-indigo-400">Q-FLOW LIVE</h1>
              <p className="text-slate-400 font-medium">Wait Time Prediction: AI-Enabled</p>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-5xl font-mono font-bold">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <button 
                onClick={() => setViewMode('admin')}
                className="flex items-center text-xs text-slate-500 mt-2 hover:text-white transition-colors"
              >
                <Lock size={12} className="mr-1" /> Admin Login
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="bg-indigo-600 rounded-[3rem] p-12 flex flex-col items-center justify-center text-center shadow-2xl shadow-indigo-500/20 border-4 border-indigo-400">
              <h2 className="text-2xl font-bold uppercase tracking-widest text-indigo-200 mb-4">Now Serving</h2>
              {currentlyServing ? (
                <>
                  <div className="text-[10rem] font-black leading-none mb-4">{currentlyServing.tokenNumber}</div>
                  <div className="bg-white/20 backdrop-blur-md px-8 py-4 rounded-3xl text-2xl font-bold animate-pulse">
                    In Session
                  </div>
                </>
              ) : (
                <div className="text-4xl font-bold text-indigo-300 italic">No session active</div>
              )}
            </div>

            <div className="bg-slate-800/50 rounded-[3rem] p-10 border border-slate-700">
              <h2 className="text-2xl font-bold mb-8 flex items-center">
                <Users className="mr-3 text-indigo-400" /> Up Next
              </h2>
              <div className="space-y-6">
                {upNext.length === 0 ? (
                  <p className="text-slate-500 text-xl italic py-12 text-center">Queue is currently clear.</p>
                ) : (
                  upNext.map((app, idx) => (
                    <div key={app.id} className="flex items-center justify-between bg-slate-800 p-6 rounded-3xl border border-slate-700 hover:border-indigo-500/50 transition-all">
                      <div className="flex items-center space-x-6">
                        <span className="text-slate-500 text-2xl font-bold">{idx + 1}</span>
                        <span className="text-4xl font-black text-white">{app.tokenNumber}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">Expected</p>
                        <p className="text-2xl font-mono font-bold text-indigo-400">{formatTime(app.predictedStartTime)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'patient') {
    return (
      <div className="min-h-screen bg-slate-50 p-6 font-inter flex flex-col max-w-2xl mx-auto shadow-2xl">
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-2">
            <div className="bg-indigo-600 p-2 rounded-lg text-white">
              <Smartphone size={20} />
            </div>
            <h1 className="font-bold text-xl text-slate-900 tracking-tight">Q-Flow Patient</h1>
          </div>
          <button onClick={() => setViewMode('admin')} className="text-slate-400 font-medium text-sm hover:text-slate-600 transition-colors">Staff Login</button>
        </header>

        <div className="flex-1">
          {patientPortalStep === 'home' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-indigo-600 rounded-[2.5rem] p-10 text-white shadow-xl shadow-indigo-200">
                <h2 className="text-indigo-200 font-bold uppercase tracking-widest text-xs mb-2">Queue Outlook</h2>
                <div className="text-6xl font-black mb-4">~{Math.round(stats.currentWaitTime)}m</div>
                <p className="text-indigo-100 text-sm font-medium leading-relaxed opacity-80">
                  Join the queue now to secure the earliest available slot.
                </p>
                <button 
                  onClick={() => { resetForm(); setPatientPortalStep('book'); }}
                  className="mt-8 w-full bg-white text-indigo-600 py-4 rounded-2xl font-black text-lg shadow-lg hover:bg-indigo-50 active:scale-95 transition-all flex items-center justify-center"
                >
                  <UserPlus size={22} className="mr-2" />
                  Get in Line
                </button>
              </div>

              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center">
                  <Monitor size={18} className="mr-2 text-indigo-500" /> Live Queue Status
                </h3>
                <div className="space-y-4">
                  {appointments.slice(0, 8).map((app) => (
                    <div key={app.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-slate-200 transition-all">
                      <div className="flex items-center space-x-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${app.status === AppointmentStatus.IN_PROGRESS ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 border border-slate-100'}`}>
                          {app.status === AppointmentStatus.IN_PROGRESS ? <Play size={16} fill="currentColor" /> : <Ticket size={16} />}
                        </div>
                        <span className="font-bold text-slate-700">{app.tokenNumber}</span>
                      </div>
                      <span className={`text-xs font-bold px-4 py-1.5 rounded-full ${
                        app.status === AppointmentStatus.IN_PROGRESS 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : 'bg-white text-slate-500 border border-slate-200 shadow-sm'
                      }`}>
                        {app.status === AppointmentStatus.IN_PROGRESS ? 'SERVING NOW' : formatTime(app.predictedStartTime)}
                      </span>
                    </div>
                  ))}
                  {appointments.length === 0 && (
                    <div className="text-center py-10">
                      <CalendarDays className="mx-auto text-slate-300 mb-2" size={40} />
                      <p className="text-slate-400 italic">No one is currently in line.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {patientPortalStep === 'book' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <button 
                onClick={() => setPatientPortalStep('home')}
                className="mb-6 flex items-center text-slate-500 font-bold text-sm hover:text-indigo-600 transition-colors"
              >
                <ArrowLeft size={16} className="mr-2" /> Back
              </button>
              
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
                <h2 className="text-2xl font-black text-slate-800 mb-2">Registration</h2>
                <p className="text-slate-500 text-sm mb-8">Enter your details to join the queue.</p>
                
                <form onSubmit={handlePatientSelfBook} className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">Your Full Name</label>
                    <input 
                      autoFocus
                      type="text" 
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">Phone (Optional)</label>
                    <input 
                      type="tel" 
                      value={newPhone}
                      onChange={e => setNewPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">Visit Reason</label>
                    <select 
                      value={newReason}
                      onChange={e => setNewReason(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none font-bold appearance-none"
                    >
                      <option>Routine Checkup</option>
                      <option>Consultation</option>
                      <option>Emergency</option>
                      <option>Lab Results</option>
                    </select>
                  </div>

                  <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100 flex items-center space-x-4">
                    <div className="bg-white p-3 rounded-2xl text-indigo-600 shadow-sm">
                      <Clock size={24} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Est. Start Time</p>
                      <p className="text-2xl font-black text-indigo-900">
                        {formatTime(new Date(currentTime.getTime() + stats.currentWaitTime * 60000))}
                      </p>
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
                  >
                    Confirm Booking
                  </button>
                </form>
              </div>
            </div>
          )}

          {patientPortalStep === 'my-status' && (
            <div className="animate-in zoom-in-95 duration-500 space-y-6">
              <div className="bg-emerald-600 rounded-[3rem] p-12 text-white text-center shadow-2xl shadow-emerald-200 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12" />
                
                <CheckCircle className="mx-auto mb-6 text-emerald-200" size={64} />
                <h2 className="text-xl font-bold mb-8 text-emerald-100">Booking Confirmed!</h2>
                
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 mb-6 border border-white/20">
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-200 mb-2">Your Ticket ID</p>
                  <div className="text-7xl font-black tracking-tighter mb-2">{myToken}</div>
                  <p className="text-sm font-medium opacity-80 italic">Screenshot this token for your visit.</p>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <span className="text-slate-500 font-bold text-sm uppercase">Estimated Start</span>
                  <span className="text-indigo-600 font-black text-xl">
                    {formatTime(appointments.find(a => a.tokenNumber === myToken)?.predictedStartTime || new Date())}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold text-sm uppercase">People Ahead</span>
                  <span className="text-slate-800 font-black text-xl">
                    {appointments.findIndex(a => a.tokenNumber === myToken)}
                  </span>
                </div>
              </div>

              <button 
                onClick={() => setPatientPortalStep('home')}
                className="w-full bg-slate-100 text-slate-500 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-colors"
              >
                Return to Live Queue
              </button>
            </div>
          )}
        </div>
        
        <footer className="mt-8 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest py-4 border-t border-slate-100">
          Q-Flow • Advanced Appointment Systems
        </footer>
      </div>
    );
  }

  // --- Admin View ---
  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center">
            <Clock className="mr-3 text-indigo-600" />
            Q-Flow <span className="text-indigo-600 ml-2">Admin</span>
          </h1>
          <p className="text-slate-500 font-medium">
            Authorized Personnel Only
          </p>
        </div>
        
        <div className="flex items-center space-x-2 bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200">
          <button 
            onClick={() => setViewMode('admin')}
            className={`flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'admin' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <LayoutDashboard size={16} className="mr-2" /> Dashboard
          </button>
          <button 
            onClick={() => setViewMode('public')}
            className={`flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'public' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Monitor size={16} className="mr-2" /> TV View
          </button>
          <button 
            onClick={() => { setViewMode('patient'); setPatientPortalStep('home'); }}
            className={`flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'patient' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Smartphone size={16} className="mr-2" /> Mobile
          </button>
        </div>

        <div className="flex items-center space-x-3">
          <button 
            onClick={handleAdminSignOut}
            className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center transition-all"
          >
            <LogOut size={14} className="mr-2" />
            Sign Out
          </button>
          <button 
            onClick={openAddModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold flex items-center transition-all shadow-lg shadow-indigo-100 active:scale-95"
          >
            <Plus size={20} className="mr-2" />
            New
          </button>
        </div>
      </header>

      {/* Main Stats */}
      <StatsCards stats={stats} insights={insights} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Queue */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center">
                <Users size={20} className="mr-2 text-indigo-500" />
                Live Queue Control
              </h2>
              <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-indigo-200">
                {appointments.length} Processing
              </span>
            </div>

            <div className="divide-y divide-slate-50">
              {appointments.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-dashed border-slate-200">
                    <CalendarDays className="text-slate-400" />
                  </div>
                  <p className="text-slate-500 font-medium">The queue is currently empty.</p>
                </div>
              ) : (
                appointments.map((app, index) => {
                  const isOverdue = app.status === AppointmentStatus.PENDING && currentTime > app.predictedStartTime;
                  
                  return (
                    <div 
                      key={app.id} 
                      className={`p-5 flex flex-col md:flex-row md:items-center justify-between transition-all gap-4 ${
                        isOverdue ? 'bg-red-50/40 border-l-4 border-l-red-500' : 'hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-black transition-all ${
                          app.status === AppointmentStatus.IN_PROGRESS 
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                            : isOverdue 
                              ? 'bg-red-100 text-red-600'
                              : 'bg-white text-slate-400 border border-slate-100'
                        }`}>
                          {app.tokenNumber.split('-')[1]}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-bold text-slate-800">{app.patientName} <span className="text-slate-400 font-mono text-xs font-medium ml-1">[{app.tokenNumber}]</span></h4>
                            {isOverdue && (
                              <span className="bg-red-100 text-red-700 text-[9px] px-2 py-0.5 rounded-full font-black flex items-center">
                                <AlertTriangle size={10} className="mr-1" /> DELAYED
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col space-y-0.5">
                            <div className="flex items-center text-xs font-medium text-slate-500">
                              <span className="mr-2">{app.reason}</span>
                              {app.notified && <span className="text-emerald-500 flex items-center"><Check size={10} className="mr-1" /> Notified</span>}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border ${
                          isOverdue ? 'bg-white border-red-200 shadow-sm shadow-red-50' : 'bg-slate-50 border-slate-100'
                        }`}>
                          <Clock size={14} className={isOverdue ? "text-red-500" : "text-slate-400"} />
                          <div>
                            <p className={`text-[9px] font-black uppercase tracking-wider ${isOverdue ? "text-red-400" : "text-slate-400"}`}>
                              {isOverdue ? "Overdue" : "Expected"}
                            </p>
                            <p className={`font-mono text-sm font-bold ${app.status === AppointmentStatus.IN_PROGRESS ? 'text-indigo-600' : isOverdue ? 'text-red-600' : 'text-slate-700'}`}>
                              {formatTime(app.predictedStartTime)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1.5">
                          {app.status === AppointmentStatus.PENDING ? (
                            <>
                              <button onClick={() => startAppointment(app.id)} className="p-2.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl transition-all shadow-sm">
                                <Play size={18} />
                              </button>
                              <button onClick={() => openRescheduleModal(app.id)} className="p-2.5 bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white rounded-xl transition-all shadow-sm">
                                <RefreshCw size={18} />
                              </button>
                              <button onClick={() => markNoShow(app.id)} className="p-2.5 bg-slate-100 text-slate-500 hover:bg-slate-600 hover:text-white rounded-xl transition-all shadow-sm">
                                <UserX size={18} />
                              </button>
                            </>
                          ) : (
                            <button onClick={() => completeAppointment(app.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl font-bold flex items-center transition-all shadow-lg shadow-emerald-50">
                              <CheckCircle size={18} className="mr-2" /> Complete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-indigo-900 rounded-[2rem] p-8 text-white relative overflow-hidden shadow-2xl shadow-indigo-200">
             <BrainCircuit className="absolute -right-8 -bottom-8 w-40 h-40 text-indigo-800 opacity-50" />
             <div className="relative z-10">
                <h3 className="font-bold text-lg mb-4 flex items-center">
                  <Zap size={20} className="mr-2 text-indigo-300 fill-indigo-300" /> AI Flow Predictions
                </h3>
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="bg-white/5 backdrop-blur-sm p-5 rounded-2xl border border-white/10">
                    <p className="text-indigo-300 text-[10px] font-black uppercase tracking-widest mb-2">Next 2 Hours</p>
                    <p className="text-white/90 text-sm leading-relaxed">
                      {insights?.prediction || "Analyzing current queue dynamics..."}
                    </p>
                  </div>
                  <div className="bg-white/5 backdrop-blur-sm p-5 rounded-2xl border border-white/10">
                    <p className="text-indigo-300 text-[10px] font-black uppercase tracking-widest mb-2">Reception Advice</p>
                    <p className="text-white/90 text-sm leading-relaxed">
                      {insights?.advice || "Preparing actionable advice..."}
                    </p>
                  </div>
                </div>
             </div>
          </div>
        </div>

        {/* Sidebar History */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
              <h2 className="text-lg font-bold text-slate-800 flex items-center">
                <History size={20} className="mr-2 text-indigo-500" />
                Activity History
              </h2>
            </div>
            <div className="p-2 space-y-2 max-h-[500px] overflow-y-auto">
              {history.map(item => (
                <div key={item.id} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border border-transparent hover:border-slate-200 transition-all">
                  <div>
                    <h5 className="text-sm font-bold text-slate-800">{item.patientName}</h5>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{item.tokenNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-xs font-black ${item.status === AppointmentStatus.NO_SHOW ? 'text-red-400' : 'text-indigo-600'}`}>
                      {item.status === AppointmentStatus.NO_SHOW ? 'NO SHOW' : item.durationMinutes + 'm'}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">{formatTime(item.actualEndTime!)}</p>
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <div className="text-center py-10 opacity-40">
                  <Clock size={32} className="mx-auto mb-2" />
                  <p className="text-sm font-medium">No history yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Admin Action Modal */}
      {modalMode && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 bg-indigo-600 text-white flex justify-between items-center">
              <h3 className="text-2xl font-black">{modalMode === 'add' ? 'Manual Entry' : 'Postpone Slot'}</h3>
              <button onClick={() => { setModalMode(null); setTargetId(null); }} className="p-2 rounded-full hover:bg-white/20 transition-colors"><XCircle /></button>
            </div>
            <form onSubmit={handleModalSubmit} className="p-8 space-y-6">
              {modalMode === 'add' ? (
                <>
                  <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Full Name" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none font-bold" required />
                  <div className="grid grid-cols-2 gap-4">
                    <input type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value)} placeholder="Phone" className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none font-bold" />
                    <select value={newReason} onChange={e => setNewReason(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-indigo-500 outline-none font-bold appearance-none">
                      <option>Routine Checkup</option>
                      <option>Consultation</option>
                      <option>Emergency</option>
                    </select>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between text-sm font-black text-slate-500 uppercase tracking-widest">
                    <span>Delay Duration</span>
                    <span className="text-indigo-600">{rescheduleMinutes}m</span>
                  </div>
                  <input type="range" min="5" max="120" step="5" value={rescheduleMinutes} onChange={e => setRescheduleMinutes(parseInt(e.target.value))} className="w-full accent-indigo-600 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer" />
                </div>
              )}

              <div className="bg-indigo-50 p-6 rounded-[2rem] border border-indigo-100 text-center">
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">AI-Adjusted Start</p>
                <p className="text-4xl font-black text-indigo-900">
                  {modalMode === 'add' ? formatTime(new Date(currentTime.getTime() + stats.currentWaitTime * 60000)) : formatTime(new Date(currentTime.getTime() + rescheduleMinutes * 60000))}
                </p>
              </div>

              <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">
                {modalMode === 'add' ? 'Confirm Booking' : 'Update Time'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
