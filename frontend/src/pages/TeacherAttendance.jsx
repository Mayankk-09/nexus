import { useState, useEffect } from 'react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { io } from 'socket.io-client';
import { Play, Sparkles, Calendar, Book } from 'lucide-react';

export default function TeacherAttendance() {
  const [session, setSession] = useState(null);
  const [qrData, setQrData] = useState(null);
  const [socket, setSocket] = useState(null);
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');

  // Auto-detection & manual select states
  const [selectedClass, setSelectedClass] = useState('Class A');
  const [selectedSubject, setSelectedSubject] = useState('Maths');
  const [detectedSlot, setDetectedSlot] = useState(null);

  useEffect(() => {
    const fetchCurrentSlot = async () => {
      try {
        const token = localStorage.getItem('token');
        const { data } = await axios.get('http://localhost:5000/api/timetable/current', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (data.active) {
          setDetectedSlot(data.slot);
          setSelectedClass(data.slot.classGroup);
          setSelectedSubject(data.slot.subject);
        }
      } catch (err) {
        console.error('Error auto-detecting slot:', err);
      }
    };
    fetchCurrentSlot();
  }, []);

  // Fetch active session or create a new one
  const startSession = async () => {
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.post('http://localhost:5000/api/attendance/start', {
        subject: selectedSubject,
        classGroup: selectedClass
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSession(data);
      
      // Connect Socket
      const newSocket = io('http://localhost:5000');
      setSocket(newSocket);
      
      newSocket.emit('join-session', data._id);
      newSocket.emit('start-qr-stream', data._id);
      
      newSocket.on('qr-sync', (payload) => {
        setQrData(payload);
        fetchRecords(data._id, token);
      });

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start session');
    }
  };

  const stopSession = async () => {
    if (!session) return;
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/attendance/stop/${session._id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (socket) {
        socket.emit('stop-qr-stream', session._id);
        socket.disconnect();
      }
      setSession(null);
      setQrData(null);
    } catch (err) {
      setError('Failed to stop session');
    }
  };

  const fetchRecords = async (sessionId, token) => {
    try {
      const { data } = await axios.get(`http://localhost:5000/api/attendance/records/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRecords(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center w-full max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Sparkles className="w-6 h-6 text-indigo-600 animate-pulse" />
        <h2 className="text-2xl font-bold text-slate-800">Broadcasting Classroom Beacon</h2>
      </div>
      
      {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm font-medium w-full text-center">{error}</div>}

      {!session ? (
        <div className="w-full flex flex-col items-center">
          {detectedSlot && (
            <div className="w-full max-w-md mb-6 p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-sm text-indigo-800 flex items-center gap-3">
              <Calendar className="w-5 h-5 text-indigo-600 flex-shrink-0" />
              <span>
                <strong>Auto-Detect Schedule:</strong> You have a slot for <strong>{detectedSlot.subject}</strong> with <strong>{detectedSlot.classGroup}</strong> right now.
              </span>
            </div>
          )}

          <div className="w-full max-w-md bg-slate-50 border border-slate-150 p-6 rounded-2xl space-y-4 mb-8">
            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Target Class / Section</label>
              <input 
                type="text" 
                value={selectedClass} 
                onChange={(e) => setSelectedClass(e.target.value)}
                placeholder="e.g. CSAM-A, ECE-B"
                className="w-full p-3 border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Subject Name</label>
              <input 
                type="text" 
                value={selectedSubject} 
                onChange={(e) => setSelectedSubject(e.target.value)}
                placeholder="e.g. Maths, Computer Science"
                className="w-full p-3 border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <button 
            onClick={startSession}
            className="flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:-translate-y-1 transition-all"
          >
            <Play className="w-5 h-5" />
            Start Session (Broadcast Beacon)
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-col md:flex-row gap-12 justify-center">
          
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 mb-3 bg-slate-50 px-4 py-1.5 rounded-full border border-slate-100">
              <Book className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-mono font-semibold text-slate-600 uppercase">
                {session.classGroup} • {session.subject}
              </span>
            </div>
            
            <p className="text-slate-500 mb-4 font-medium uppercase tracking-widest text-xs">Scan with Nexus App</p>
            
            <div 
              className={`p-4 rounded-xl border-8 transition-colors duration-500 bg-white`}
              style={{ borderColor: qrData ? qrData.colorBorder : '#e2e8f0' }}
            >
              {qrData ? (
                <QRCodeSVG 
                  value={JSON.stringify({ sessionId: session._id, key: qrData.key, color: qrData.colorBorder })} 
                  size={256} 
                  level="H" 
                />
              ) : (
                <div className="w-64 h-64 flex items-center justify-center bg-slate-100 animate-pulse text-slate-400">
                  Generating...
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              <p className="text-sm text-green-600 font-medium">Session Active & Broadcasting</p>
            </div>

            <button 
              onClick={stopSession}
              className="mt-8 px-6 py-2 bg-red-50 text-red-600 font-semibold rounded-lg hover:bg-red-100 transition-colors"
            >
              End Session
            </button>
          </div>

          <div className="w-full max-w-md bg-slate-50 rounded-xl p-6 border border-slate-150">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2">
              Marked Present ({records.length})
            </h3>
            {records.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-8">Waiting for students to scan...</p>
            ) : (
              <ul className="space-y-3 max-h-96 overflow-y-auto">
                {records.map(record => (
                  <li key={record._id} className="flex items-center bg-white p-3 rounded border border-slate-100 shadow-sm">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold mr-3">
                      {record.studentId.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{record.studentId.name}</p>
                      <p className="text-xs text-slate-400">{new Date(record.timestamp).toLocaleTimeString()}</p>
                    </div>
                    <div className="ml-auto text-green-500 font-medium text-sm">Present</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
