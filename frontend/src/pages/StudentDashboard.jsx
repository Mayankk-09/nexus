import { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { Scan, BookOpen, User as UserIcon, LogOut, Calendar, FileSpreadsheet, AlertTriangle, ClipboardList, CheckCircle2, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import StudentScanner from './StudentScanner';
import StudentAssignments from './StudentAssignments';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [activeClassSlot, setActiveClassSlot] = useState(null);
  const [timetable, setTimetable] = useState([]);
  const [isEditingClass, setIsEditingClass] = useState(false);
  const [newClassGroup, setNewClassGroup] = useState('');
  const [updateError, setUpdateError] = useState('');

  const handleClassUpdate = async (e) => {
    e.preventDefault();
    setUpdateError('');
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.put('http://localhost:5000/api/auth/update-class', {
        classGroup: newClassGroup
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const updatedUser = { ...user, classGroup: data.classGroup };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setIsEditingClass(false);
    } catch (err) {
      setUpdateError(err.response?.data?.message || 'Failed to update class group');
    }
  };

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        const { data } = await axios.get('http://localhost:5000/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        setUser(data);
        setNewClassGroup(data.classGroup || '');
        localStorage.setItem('user', JSON.stringify(data));
      } catch (err) {
        console.error('Error fetching student profile:', err);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
      }
    };

    fetchUserProfile();
  }, [navigate]);

  useEffect(() => {
    if (!user) return;
    
    const fetchTimetableAndCheck = async () => {
      try {
        const token = localStorage.getItem('token');
        const { data } = await axios.get('http://localhost:5000/api/timetable/student', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTimetable(data);
        checkActiveSlot(data);
      } catch (err) {
        console.error('Error fetching timetable:', err);
      }
    };

    fetchTimetableAndCheck();
    const interval = setInterval(() => {
      if (timetable.length > 0) checkActiveSlot(timetable);
    }, 15000);

    return () => clearInterval(interval);
  }, [user, timetable.length]);

  const checkActiveSlot = (slots) => {
    const now = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = days[now.getDay()];
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const currentTime = `${hours}:${mins}`;

    const active = slots.find(s => {
      return s.day === currentDay && s.startTime <= currentTime && s.endTime >= currentTime;
    });
    setActiveClassSlot(active || null);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row overflow-x-hidden selection:bg-cyan-500/30">
      {/* Background Effects */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-600/10 blur-[120px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px]"></div>
      </div>

      {/* Sidebar / Bottom Navigation - Mobile Responsive */}
      <aside className="w-full md:w-64 bg-slate-900/80 backdrop-blur-xl border-t md:border-t-0 md:border-r border-slate-800/40 flex flex-row md:flex-col fixed bottom-0 left-0 md:relative md:bottom-auto md:left-auto h-16 md:h-screen z-50 px-2 md:px-0 md:py-6 justify-between md:justify-start items-center md:items-stretch shadow-2xl">
        <div className="hidden md:flex p-6 items-center">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-500 flex items-center justify-center font-bold text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.5)]">
            N
          </div>
          <span className="ml-3 font-extrabold text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
            NEXUS
          </span>
        </div>

        <nav className="flex flex-row md:flex-col flex-1 justify-around md:justify-start md:space-y-1.5 md:px-4 w-full">
          <NavItem to="/student" icon={<UserIcon className="w-5 h-5" />} label="Overview" active={location.pathname === '/student'} />
          <NavItem to="/student/scan" icon={<Scan className="w-5 h-5" />} label="Scanner" active={location.pathname.includes('/scan')} />
          <NavItem to="/student/attendance" icon={<CheckCircle2 className="w-5 h-5" />} label="Attendance" active={location.pathname.includes('/attendance')} />
          <NavItem to="/student/timetable" icon={<Calendar className="w-5 h-5" />} label="Timetable" active={location.pathname.includes('/timetable')} />
          <NavItem to="/student/marksheet" icon={<FileSpreadsheet className="w-5 h-5" />} label="Marksheet" active={location.pathname.includes('/marksheet')} />
          <NavItem to="/student/forms" icon={<ClipboardList className="w-5 h-5" />} label="Alert Forms" active={location.pathname.includes('/forms')} />
          
          <button 
            onClick={handleLogout} 
            className="flex md:hidden items-center justify-center p-3 text-slate-400 hover:text-red-400 transition-all"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </nav>

        <div className="hidden md:block p-4 mt-auto">
          <button onClick={handleLogout} className="flex items-center w-full px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-950/30 rounded-xl transition-all group font-medium text-sm">
            <LogOut className="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 relative z-10 overflow-y-auto">
        {/* Class Alert Banner */}
        {activeClassSlot && (
          <div className="mb-6 p-4 bg-cyan-950/50 border border-cyan-500/30 rounded-2xl flex justify-between items-center shadow-[0_0_20px_rgba(6,182,212,0.15)] backdrop-blur-md">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
              </span>
              <div>
                <p className="text-sm font-bold text-white leading-tight">Class Active Now</p>
                <p className="text-xs text-cyan-300 font-mono mt-0.5">
                  <strong>{activeClassSlot.subject}</strong> is currently active for {user.classGroup}.
                </p>
              </div>
            </div>
            <Link to="/student/scan" className="text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-4 py-2 rounded-xl font-bold transition-all shadow-[0_0_10px_rgba(6,182,212,0.3)] hover:-translate-y-0.5">
              Sync Attendance
            </Link>
          </div>
        )}

        <header className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl md:text-3xl font-light tracking-tight text-white">
              Welcome, <span className="font-bold text-cyan-400">{user.name}</span>
            </h2>
            {isEditingClass ? (
              <form onSubmit={handleClassUpdate} className="flex flex-wrap items-center gap-2 mt-1">
                <input
                  type="text"
                  value={newClassGroup}
                  onChange={(e) => setNewClassGroup(e.target.value)}
                  placeholder="e.g. CSAM-A"
                  className="bg-slate-900 border border-cyan-500/50 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono w-32"
                  required
                />
                <button 
                  type="submit" 
                  className="text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-2.5 py-1 rounded-lg font-bold transition-all shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                >
                  Save
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    setIsEditingClass(false);
                    setNewClassGroup(user.classGroup || '');
                    setUpdateError('');
                  }}
                  className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-350 px-2.5 py-1 rounded-lg transition-all"
                >
                  Cancel
                </button>
                {updateError && (
                  <span className="text-[10px] text-red-400 font-semibold font-mono block w-full mt-1">
                    {updateError}
                  </span>
                )}
              </form>
            ) : (
              <div className="flex items-center gap-2 mt-1">
                <p className="text-slate-400 text-xs uppercase tracking-widest font-mono">
                  Student Profile ({user.classGroup || 'No Class Group'})
                </p>
                <button
                  onClick={() => setIsEditingClass(true)}
                  className="text-[10px] bg-slate-900 hover:bg-slate-850 text-cyan-400 hover:text-cyan-300 px-2 py-0.5 rounded border border-slate-800 transition-all font-semibold font-mono"
                >
                  [Change]
                </button>
              </div>
            )}
          </div>
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full border border-cyan-500/30 bg-slate-900/60 backdrop-blur flex items-center justify-center shadow-[0_0_10px_rgba(6,182,212,0.2)] font-bold text-cyan-400 text-lg">
            {user.name.charAt(0).toUpperCase()}
          </div>
        </header>

        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<FadeIn><StudentOverview user={user} timetable={timetable} /></FadeIn>} />
            <Route path="/scan" element={<FadeIn><StudentScanner /></FadeIn>} />
            <Route path="/attendance" element={<FadeIn><StudentAttendanceTrack /></FadeIn>} />
            <Route path="/timetable" element={<FadeIn><StudentTimetable timetable={timetable} /></FadeIn>} />
            <Route path="/marksheet" element={<FadeIn><StudentMarksheet /></FadeIn>} />
            <Route path="/forms" element={<FadeIn><StudentForms /></FadeIn>} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavItem({ to, icon, label, active }) {
  return (
    <Link 
      to={to} 
      className={`flex items-center justify-center md:justify-start px-3 py-3 rounded-xl transition-all relative overflow-hidden group
        ${active ? 'text-white' : 'text-slate-400 hover:text-cyan-300'}`}
      title={label}
    >
      {active && (
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-500/5 border border-cyan-500/20 rounded-xl" />
      )}
      <div className="relative z-10 flex items-center">
        {icon}
        <span className="hidden md:inline ml-3 font-semibold text-sm">{label}</span>
      </div>
    </Link>
  );
}

function FadeIn({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}

// Student Overview Panel (Dynamic)
function StudentOverview({ user, timetable }) {
  const [overallRate, setOverallRate] = useState('0%');
  const [totalSubjects, setTotalSubjects] = useState(0);
  const [pendingForms, setPendingForms] = useState(0);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const summaryRes = await axios.get('http://localhost:5000/api/attendance/summary', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const formsRes = await axios.get('http://localhost:5000/api/forms', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        // Compute overall rate
        const data = summaryRes.data;
        setTotalSubjects(data.length);
        if (data.length > 0) {
          const sum = data.reduce((acc, curr) => acc + curr.percentage, 0);
          setOverallRate(`${Math.round(sum / data.length)}%`);
        } else {
          setOverallRate('100%'); // Default if no classes yet
        }

        // Count pending uncompleted forms
        const pending = formsRes.data.filter(f => !f.isCompleted).length;
        setPendingForms(pending);

      } catch (err) {
        console.error('Error fetching dashboard summary statistics:', err);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/40 p-6 rounded-2xl relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl pointer-events-none"></div>
          <p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Overall Attendance</p>
          <p className="text-4xl font-extrabold text-cyan-400 mt-2 tracking-tight shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            {overallRate}
          </p>
          <p className="text-xs text-slate-500 mt-4 font-mono">Calculated across {totalSubjects} courses</p>
        </div>

        <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/40 p-6 rounded-2xl relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl pointer-events-none"></div>
          <p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Academic Classes</p>
          <p className="text-4xl font-extrabold text-blue-400 mt-2 tracking-tight">
            {timetable.length}
          </p>
          <p className="text-xs text-slate-500 mt-4 font-mono">Assigned in weekly timetable</p>
        </div>

        <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/40 p-6 rounded-2xl relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl pointer-events-none"></div>
          <p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Pending Forms</p>
          <p className={`text-4xl font-extrabold mt-2 tracking-tight ${pendingForms > 0 ? 'text-red-400 animate-pulse' : 'text-slate-350'}`}>
            {pendingForms}
          </p>
          <p className="text-xs text-slate-500 mt-4 font-mono">Requires action by end of day</p>
        </div>
      </div>

      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/50 p-6 md:p-8 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-6 shadow-lg">
        <div className="space-y-2 text-center md:text-left">
          <h3 className="text-xl font-bold text-white">Classroom Attendance System</h3>
          <p className="text-slate-400 text-sm max-w-md">Initialize the camera module to lock onto the live rotating attendance beacon in the classroom.</p>
        </div>
        <Link 
          to="/student/scan" 
          className="w-full md:w-auto text-center px-8 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] active:scale-95 duration-200"
        >
          Open Scanner
        </Link>
      </div>
    </div>
  );
}

// Attendance Tracks (Subject-wise breakdown)
function StudentAttendanceTrack() {
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const token = localStorage.getItem('token');
        const { data } = await axios.get('http://localhost:5000/api/attendance/summary', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setSummary(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  if (loading) {
    return <div className="text-slate-400 font-mono text-sm">Querying attendance registries...</div>;
  }

  return (
    <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/40 p-6 md:p-8 rounded-2xl shadow-2xl">
      <h3 className="text-xl font-bold text-white mb-6">Subject Attendance Check</h3>

      {summary.length === 0 ? (
        <p className="text-slate-500 text-sm py-8 text-center font-mono">No active attendance logs recorded for your subjects yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {summary.map(item => (
            <div key={item.subject} className="bg-slate-950/60 p-5 rounded-xl border border-slate-800/40 relative overflow-hidden">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-white">{item.subject}</span>
                <span className={`text-sm font-mono font-semibold ${item.percentage >= 75 ? 'text-green-400' : 'text-red-400'}`}>
                  {item.percentage}%
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mb-4">
                Attended: {item.attended} / Total classes: {item.total}
              </p>
              
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    item.percentage >= 75 
                      ? 'bg-gradient-to-r from-emerald-500 to-green-400' 
                      : 'bg-gradient-to-r from-rose-500 to-red-500'
                  }`} 
                  style={{ width: `${item.percentage}%` }}
                ></div>
              </div>
              
              {item.percentage < 75 && (
                <div className="mt-3 flex items-center gap-1.5 text-[10px] text-red-400 font-semibold bg-red-950/20 px-2 py-1 rounded border border-red-900/20 w-fit">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Below 75% Attendance Warning
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Student Timetable View
function StudentTimetable({ timetable }) {
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  return (
    <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/40 p-6 md:p-8 rounded-2xl shadow-2xl">
      <h3 className="text-xl font-bold text-white mb-6">Class Schedule</h3>

      <div className="space-y-6">
        {weekdays.map(day => {
          const daySlots = timetable.filter(t => t.day === day).sort((a,b) => a.startTime.localeCompare(b.startTime));

          return (
            <div key={day} className="border-l-2 border-slate-800 pl-4 py-1">
              <h4 className="text-cyan-400 font-bold text-sm uppercase tracking-wider mb-3">{day}</h4>
              
              {daySlots.length === 0 ? (
                <p className="text-slate-600 text-xs font-mono pl-2">No lectures scheduled</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {daySlots.map(slot => (
                    <div key={slot._id} className="bg-slate-950/60 border border-slate-800/30 rounded-xl p-4 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-white">{slot.subject}</p>
                        <p className="text-xs text-slate-500 mt-1 font-medium">Instructor: {slot.teacherId?.name || 'Unassigned'}</p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-3 py-1 bg-slate-900 border border-slate-800 text-cyan-300 font-mono text-xs rounded-lg">
                          {slot.startTime} - {slot.endTime}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Student Marksheet Matrix
function StudentMarksheet() {
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGrades = async () => {
      try {
        const token = localStorage.getItem('token');
        const { data } = await axios.get('http://localhost:5000/api/grades/my', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setGrades(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchGrades();
  }, []);

  if (loading) {
    return <div className="text-slate-400 font-mono text-sm">Compiling marksheet transcripts...</div>;
  }

  // Get all unique exam types dynamically from the student's grades list
  const examTypes = [...new Set(grades.map(g => g.examType))].sort();

  // Compile grades into row format
  const subjectsMap = {};
  grades.forEach(g => {
    if (!subjectsMap[g.subject]) {
      subjectsMap[g.subject] = {
        subject: g.subject,
        scores: {},
        totalObtained: 0,
        totalMax: 0
      };
    }
    subjectsMap[g.subject].scores[g.examType] = `${g.marks}/${g.maxMarks}`;
    subjectsMap[g.subject].totalObtained += g.marks;
    subjectsMap[g.subject].totalMax += g.maxMarks;
  });

  const subjectGrades = Object.values(subjectsMap);

  return (
    <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/40 p-6 md:p-8 rounded-2xl shadow-2xl overflow-hidden">
      <h3 className="text-xl font-bold text-white mb-6">Centralized Grade Sheet</h3>

      {subjectGrades.length === 0 ? (
        <p className="text-slate-500 text-sm py-8 text-center font-mono">No grades published for you yet.</p>
      ) : (
        <div className="border border-slate-800/60 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800/60 text-xs font-mono font-semibold text-slate-400 uppercase">
                <th className="p-4">Subject</th>
                {examTypes.map(type => (
                  <th key={type} className="p-4 text-center">{type}</th>
                ))}
                <th className="p-4 text-center">Cumulative</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {subjectGrades.map(item => (
                <tr key={item.subject} className="text-sm text-slate-350 hover:bg-slate-900/20 transition-colors">
                  <td className="p-4 font-bold text-white">{item.subject}</td>
                  {examTypes.map(type => (
                    <td key={type} className="p-4 text-center font-mono">
                      {item.scores[type] || '-'}
                    </td>
                  ))}
                  <td className="p-4 text-center font-mono text-cyan-400 font-bold">
                    {item.totalMax > 0 ? `${item.totalObtained}/${item.totalMax}` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Student Alert Forms Tab (Urgent Paperwork)
function StudentForms() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchForms = async () => {
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.get('http://localhost:5000/api/forms', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setForms(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const handleComplete = async (formId, link) => {
    window.open(link, '_blank');
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/forms/${formId}/complete`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchForms();
    } catch (err) {
      console.error('Error completing form submission:', err);
    }
  };

  const isDueToday = (dueDateStr) => {
    const today = new Date().toDateString();
    const due = new Date(dueDateStr).toDateString();
    return today === due;
  };

  if (loading) {
    return <div className="text-slate-400 font-mono text-sm">Querying pending directives...</div>;
  }

  const pendingForms = forms.filter(f => !f.isCompleted);
  const completedForms = forms.filter(f => f.isCompleted);

  return (
    <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/40 p-6 md:p-8 rounded-2xl shadow-2xl">
      <h3 className="text-xl font-bold text-white mb-6">Urgent Administrative Actions</h3>

      <div className="space-y-8">
        <div>
          <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-red-400 mb-4 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Pending Action Forms ({pendingForms.length})
          </h4>
          
          {pendingForms.length === 0 ? (
            <p className="text-slate-500 text-sm font-mono bg-slate-950/20 p-4 border border-slate-800/30 rounded-xl">
              All directives completed. No pending actions.
            </p>
          ) : (
            <div className="space-y-4">
              {pendingForms.map(form => {
                const urgent = isDueToday(form.dueDate);
                return (
                  <div 
                    key={form._id} 
                    className={`p-5 rounded-xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all ${
                      urgent 
                        ? 'bg-red-950/20 border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)]' 
                        : 'bg-slate-950/60 border-slate-800/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{form.title}</span>
                        {urgent && (
                          <span className="text-[10px] bg-red-500 text-white font-bold font-mono px-2 py-0.5 rounded animate-pulse">
                            DUE TODAY
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-1">
                        Deadline: {new Date(form.dueDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                      </p>
                    </div>
                    
                    <button
                      onClick={() => handleComplete(form._id, form.link)}
                      className={`w-full md:w-auto px-5 py-2.5 font-bold rounded-lg text-xs transition-colors ${
                        urgent 
                          ? 'bg-red-500 hover:bg-red-650 text-white shadow-lg' 
                          : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      }`}
                    >
                      Fill paperwork
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {completedForms.length > 0 && (
          <div>
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-green-400 mb-4 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Completed History ({completedForms.length})
            </h4>
            <div className="space-y-3 opacity-60">
              {completedForms.map(form => (
                <div key={form._id} className="bg-slate-950/30 p-4 rounded-xl border border-slate-800/20 flex justify-between items-center">
                  <div>
                    <span className="text-slate-350 line-through font-medium">{form.title}</span>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">Submitted verification logged</p>
                  </div>
                  <span className="text-xs text-green-400 font-mono font-semibold flex items-center gap-1">
                    ✓ Verified
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
