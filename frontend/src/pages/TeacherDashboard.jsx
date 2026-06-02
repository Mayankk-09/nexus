import { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { Users, Calendar, LogOut, BookOpen, QrCode, FileSpreadsheet, AlertCircle } from 'lucide-react';
import axios from 'axios';
import TeacherAttendance from './TeacherAttendance';
import TeacherAssignments from './TeacherAssignments';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);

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
        localStorage.setItem('user', JSON.stringify(data));
      } catch (err) {
        console.error('Error fetching teacher profile:', err);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
      }
    };

    fetchUserProfile();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar - Light Theme */}
      <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col shrink-0">
        <div className="mb-10 flex items-center">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]">
            N
          </div>
          <div className="ml-3">
            <span className="font-bold text-xl tracking-wider text-indigo-600 block leading-tight">
              NEXUS
            </span>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Teacher Portal</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          <SidebarLink to="/teacher" icon={<Users className="w-5 h-5" />} label="Students Overview" active={location.pathname === '/teacher'} />
          <SidebarLink to="/teacher/attendance" icon={<QrCode className="w-5 h-5" />} label="Take Attendance" active={location.pathname === '/teacher/attendance'} />
          <SidebarLink to="/teacher/assignments" icon={<BookOpen className="w-5 h-5" />} label="Assignments" active={location.pathname === '/teacher/assignments'} />
          <SidebarLink to="/teacher/marks" icon={<FileSpreadsheet className="w-5 h-5" />} label="Upload Marks" active={location.pathname === '/teacher/marks'} />
          <SidebarLink to="/teacher/forms" icon={<AlertCircle className="w-5 h-5" />} label="Create Form Alert" active={location.pathname === '/teacher/forms'} />
        </nav>

        <div className="mt-auto border-t border-slate-100 pt-6">
          <div className="flex items-center mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              {user.name.charAt(0)}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-500">Teacher</p>
            </div>
          </div>
          <button onClick={handleLogout} className="flex items-center w-full px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium text-sm">
            <LogOut className="w-4 h-4 mr-3" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        <header className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Welcome, {user.name}</h2>
          <p className="text-slate-500 text-sm">Nexus Classroom Management Command Module.</p>
        </header>

        <Routes>
          <Route path="/" element={<TeacherOverview />} />
          <Route path="/attendance" element={<TeacherAttendance />} />
          <Route path="/assignments" element={<TeacherAssignments />} />
          <Route path="/marks" element={<TeacherMarks />} />
          <Route path="/forms" element={<TeacherForms />} />
        </Routes>
      </main>
    </div>
  );
}

function SidebarLink({ to, icon, label, active }) {
  return (
    <Link 
      to={to} 
      className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
        active 
          ? 'bg-indigo-50 text-indigo-600' 
          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      <span className="mr-3">{icon}</span>
      {label}
    </Link>
  );
}

function TeacherOverview() {
  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
      <h3 className="text-lg font-bold text-slate-800 mb-4">Classroom Administration</h3>
      <p className="text-slate-600 text-sm mb-6">Select a module from the sidebar navigation to start attendance streams, upload course grades, post assignments, or alert students with critical forms.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-slate-50 rounded-xl border border-slate-100">
          <h4 className="font-semibold text-slate-700 mb-2">Live Beacon Sync</h4>
          <p className="text-xs text-slate-500">Generates rotating dual-key secure beacons synced with the student's camera uplink.</p>
        </div>
        <div className="p-6 bg-slate-50 rounded-xl border border-slate-100">
          <h4 className="font-semibold text-slate-700 mb-2">Centralized Grading Sheets</h4>
          <p className="text-xs text-slate-500">Log subject grades by exam types. Data compiles on student checksheets automatically.</p>
        </div>
      </div>
    </div>
  );
}

function TeacherMarks() {
  const [classGroup, setClassGroup] = useState('Class A');
  const [subject, setSubject] = useState('Maths');
  const [examType, setExamType] = useState('Mid-term');
  const [customExamType, setCustomExamType] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [students, setStudents] = useState([]);
  const [marksData, setMarksData] = useState({}); // studentId: marks
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.get(`http://localhost:5000/api/grades/students/${classGroup}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(data);
      
      // Initialize marks
      const initialMarks = {};
      data.forEach(s => {
        initialMarks[s._id] = '';
      });
      setMarksData(initialMarks);
      setError('');
      setSuccess('');
    } catch (err) {
      setError('Failed to fetch class list');
    }
  };

  useEffect(() => {
    if (classGroup.trim() !== '') {
      fetchStudents();
    }
  }, [classGroup]);

  const handleMarkChange = (studentId, val) => {
    setMarksData({
      ...marksData,
      [studentId]: val
    });
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    const activeExamType = examType === 'Other' ? customExamType : examType;
    if (!activeExamType || activeExamType.trim() === '') {
      setError('Exam Type is required');
      return;
    }

    // Prepare payload
    const gradesData = Object.keys(marksData).map(id => ({
      studentId: id,
      marks: marksData[id] === '' ? 0 : Number(marksData[id])
    }));

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/grades/upload', {
        classGroup,
        subject,
        examType: activeExamType,
        maxMarks,
        gradesData
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuccess('Grades uploaded and compiled successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload grades');
    }
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100 max-w-3xl">
      <h3 className="text-xl font-bold text-slate-800 mb-6">Log Subject Marks</h3>

      {success && <div className="bg-emerald-50 text-emerald-700 p-3 rounded-lg mb-4 text-sm font-medium">{success}</div>}
      {error && <div className="bg-red-50 text-red-750 p-3 rounded-lg mb-4 text-sm font-medium">{error}</div>}

      <form onSubmit={handleUpload} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col space-y-1">
            <label className="text-sm font-semibold text-slate-700">Class / Section</label>
            <input
              type="text"
              value={classGroup}
              onChange={(e) => setClassGroup(e.target.value)}
              placeholder="e.g. CSAM-A, ECE-B"
              className="p-3 border border-slate-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              required
            />
          </div>

          <div className="flex flex-col space-y-1">
            <label className="text-sm font-semibold text-slate-700">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="p-3 border border-slate-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              required
            />
          </div>
        </div>

        <div className="flex flex-col space-y-2">
          <label className="text-sm font-semibold text-slate-700">Exam Type</label>
          <div className="flex flex-wrap gap-4 items-center">
            {['Mid-term', 'Internal', 'End-term', 'Practical', 'Other'].map((type) => (
              <label key={type} className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-600">
                <input
                  type="radio"
                  name="examType"
                  value={type}
                  checked={examType === type}
                  onChange={() => setExamType(type)}
                  className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                />
                {type}
              </label>
            ))}

            {examType === 'Other' && (
              <input
                type="text"
                value={customExamType}
                onChange={(e) => setCustomExamType(e.target.value)}
                placeholder="Specify Custom Exam (e.g. Quiz 1)"
                className="p-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                required
              />
            )}
          </div>
        </div>

        <div className="flex flex-col space-y-1 w-32">
          <label className="text-sm font-semibold text-slate-700">Max Marks</label>
          <input
            type="number"
            value={maxMarks}
            onChange={(e) => setMaxMarks(e.target.value)}
            className="p-3 border border-slate-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-center"
            min="1"
            required
          />
        </div>

        {students.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl text-slate-400 text-sm">
            No students registered in {classGroup}
          </div>
        ) : (
          <div className="border border-slate-150 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-150 text-xs font-semibold text-slate-500 uppercase">
                  <th className="p-4">Student Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4 w-32 text-center">Marks Obtained</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map(s => (
                  <tr key={s._id} className="text-sm text-slate-700">
                    <td className="p-4 font-medium">{s.name}</td>
                    <td className="p-4 text-slate-500">{s.email}</td>
                    <td className="p-4 text-center">
                      <input
                        type="number"
                        value={marksData[s._id] !== undefined ? marksData[s._id] : ''}
                        onChange={(e) => handleMarkChange(s._id, e.target.value)}
                        placeholder={`/ ${maxMarks}`}
                        max={maxMarks}
                        min="0"
                        className="w-20 p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center bg-white"
                        required
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <button
          type="submit"
          disabled={students.length === 0}
          className="w-full md:w-auto px-8 py-3 bg-indigo-600 hover:bg-indigo-750 text-white font-bold rounded-xl shadow-lg shadow-indigo-150 transition-colors disabled:opacity-50"
        >
          Publish Marks
        </button>
      </form>
    </div>
  );
}

function TeacherForms() {
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/forms', {
        title,
        link,
        dueDate
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuccess('Important form alert published successfully.');
      setTitle('');
      setLink('');
      setDueDate('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create form alert');
    }
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100 max-w-xl">
      <h3 className="text-xl font-bold text-slate-800 mb-6">Create Administrative Alert Form</h3>
      <p className="text-slate-500 text-sm mb-6">Alert students to fill essential paperwork or questionnaires. If the deadline is today, it triggers an urgent alarm on their dashboard.</p>

      {success && <div className="bg-emerald-50 text-emerald-700 p-3 rounded-lg mb-4 text-sm font-medium">{success}</div>}
      {error && <div className="bg-red-50 text-red-750 p-3 rounded-lg mb-4 text-sm font-medium">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col space-y-1">
          <label className="text-sm font-semibold text-slate-700">Form Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Elective Preferences Form"
            className="p-3 border border-slate-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            required
          />
        </div>

        <div className="flex flex-col space-y-1">
          <label className="text-sm font-semibold text-slate-700">Form Link</label>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://forms.google.com/..."
            className="p-3 border border-slate-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            required
          />
        </div>

        <div className="flex flex-col space-y-1">
          <label className="text-sm font-semibold text-slate-700">Due Date</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="p-3 border border-slate-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            required
          />
        </div>

        <button
          type="submit"
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-750 text-white font-bold rounded-xl shadow-lg shadow-indigo-150 transition-colors"
        >
          Publish Alert
        </button>
      </form>
    </div>
  );
}
