import { useState, useEffect } from 'react';
import axios from 'axios';
import { BookOpen, ExternalLink, Calendar } from 'lucide-react';

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        const token = localStorage.getItem('token');
        const { data } = await axios.get('http://localhost:5000/api/assignments', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAssignments(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAssignments();
  }, []);

  return (
    <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/50 p-6 md:p-10 rounded-2xl min-h-[500px]">
      <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 mb-8 flex items-center">
        <BookOpen className="w-6 h-6 mr-3 text-cyan-400" />
        Classroom Feed
      </h2>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin"></div>
        </div>
      ) : assignments.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-slate-700/50 rounded-xl">
          <BookOpen className="w-12 h-12 text-slate-700 mx-auto mb-4" />
          <p className="text-slate-400 font-mono">No active missions available.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assignments.map((assignment, index) => (
            <div 
              key={assignment._id} 
              className="bg-slate-950 border border-slate-800 rounded-xl p-6 relative overflow-hidden group hover:border-cyan-500/30 transition-all"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl group-hover:bg-cyan-500/10 transition-all"></div>
              
              <div className="flex justify-between items-start mb-4 relative z-10">
                <h3 className="text-lg font-bold text-slate-100">{assignment.title}</h3>
                <span className="flex items-center text-xs text-slate-500 font-mono bg-slate-900 px-2 py-1 rounded">
                  <Calendar className="w-3 h-3 mr-1" />
                  {new Date(assignment.createdAt).toLocaleDateString()}
                </span>
              </div>
              
              <p className="text-slate-400 text-sm mb-6 relative z-10">{assignment.description}</p>
              
              {assignment.fileUrl && (
                <a 
                  href={assignment.fileUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-sm font-medium text-cyan-400 hover:text-cyan-300 relative z-10"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Access Data Module
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
