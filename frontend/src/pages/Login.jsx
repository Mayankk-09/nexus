import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('student'); // 'student' or 'teacher'
  const [formData, setFormData] = useState({ name: '', email: '', password: '', adminKey: '', classGroup: '' });
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // OTP Verification States
  const [showOTPVerify, setShowOTPVerify] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    const url = isLogin ? 'http://localhost:5000/api/auth/login' : 'http://localhost:5000/api/auth/register';
    
    try {
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : { ...formData, role };

      const { data } = await axios.post(url, payload);
      
      if (data.needsVerification) {
        setVerifyEmail(payload.email || data.email);
        setShowOTPVerify(true);
        setSuccessMessage(data.message);
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data));
      
      if (data.role === 'teacher') {
        navigate('/teacher');
      } else {
        navigate('/student');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    try {
      const { data } = await axios.post('http://localhost:5000/api/auth/verify-otp', {
        email: verifyEmail,
        otpCode
      });
      setSuccessMessage(data.message);
      setShowOTPVerify(false);
      setOtpCode('');
      setFormData({ ...formData, email: verifyEmail });
      setIsLogin(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    }
  };

  const handleResendOTP = async () => {
    setError('');
    setSuccessMessage('');
    try {
      const { data } = await axios.post('http://localhost:5000/api/auth/resend-otp', {
        email: verifyEmail
      });
      setSuccessMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend verification code');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500">
      <div className="bg-white/10 backdrop-blur-lg border border-white/20 p-8 rounded-2xl shadow-2xl w-full max-w-md">
        
        {showOTPVerify ? (
          <div>
            <h2 className="text-3xl font-bold text-white text-center mb-4">
              Verify Account
            </h2>
            <p className="text-sm text-white/85 text-center mb-6 leading-relaxed">
              Please enter the 6-digit verification code sent to <span className="font-semibold text-cyan-300">{verifyEmail}</span>.
            </p>

            {error && <div className="bg-red-500/20 text-red-100 p-3 rounded mb-4 text-center text-sm font-medium">{error}</div>}
            {successMessage && <div className="bg-emerald-500/20 text-emerald-100 p-3 rounded mb-4 text-center text-sm font-medium">{successMessage}</div>}

            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <input 
                name="otpCode" 
                type="text" 
                placeholder="000000" 
                required
                maxLength="6"
                value={otpCode} 
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white text-center text-2xl font-bold tracking-[8px] placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all font-mono"
              />

              <button type="submit" className="w-full py-3 bg-white text-purple-600 font-bold rounded-lg hover:bg-white/90 transition-all shadow-lg mt-6">
                Verify Account Code
              </button>
            </form>

            <div className="flex justify-between items-center mt-6 text-sm">
              <button 
                type="button" 
                onClick={handleResendOTP} 
                className="text-white/80 hover:text-white font-semibold hover:underline"
              >
                Resend Code
              </button>
              <button 
                type="button" 
                onClick={() => {
                  setShowOTPVerify(false);
                  setError('');
                  setSuccessMessage('');
                }} 
                className="text-white/80 hover:text-white font-semibold hover:underline"
              >
                Back to Login
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex justify-center mb-6">
              <div className="bg-white/20 p-1 rounded-full flex">
                <button 
                  type="button"
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${role === 'student' ? 'bg-white text-purple-600 shadow' : 'text-white'}`}
                  onClick={() => {
                    setRole('student');
                    setError('');
                    setSuccessMessage('');
                  }}
                >
                  Student
                </button>
                <button 
                  type="button"
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${role === 'teacher' ? 'bg-white text-purple-600 shadow' : 'text-white'}`}
                  onClick={() => {
                    setRole('teacher');
                    setError('');
                    setSuccessMessage('');
                  }}
                >
                  Teacher
                </button>
              </div>
            </div>

            <h2 className="text-3xl font-bold text-white text-center mb-8">
              {isLogin ? `Welcome Back, ${role === 'teacher' ? 'Teacher' : 'Student'}` : `Create ${role === 'teacher' ? 'Teacher' : 'Student'} Account`}
            </h2>

            {error && <div className="bg-red-500/20 text-red-100 p-3 rounded mb-4 text-center text-sm">{error}</div>}
            {successMessage && <div className="bg-emerald-500/20 text-emerald-100 p-3 rounded mb-4 text-center text-sm">{successMessage}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <input 
                  name="name" type="text" placeholder="Full Name" required
                  value={formData.name} onChange={handleChange}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all"
                />
              )}
              <input 
                name="email" type="email" placeholder="Email Address" required
                value={formData.email} onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all"
              />
              <input 
                name="password" type="password" placeholder="Password" required
                value={formData.password} onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all"
              />
              
              {!isLogin && role === 'teacher' && (
                <input 
                  name="adminKey" type="password" placeholder="Admin Secret Key" required
                  value={formData.adminKey} onChange={handleChange}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all"
                />
              )}

              {!isLogin && role === 'student' && (
                <div className="flex flex-col space-y-1">
                  <label className="text-white/60 text-xs ml-1 font-medium font-mono uppercase tracking-wider">Class / Section Name</label>
                  <input
                    name="classGroup"
                    type="text"
                    placeholder="e.g. CSAM-A, ECE-B"
                    required
                    value={formData.classGroup}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all"
                  />
                </div>
              )}

              <button type="submit" className="w-full py-3 bg-white text-purple-600 font-bold rounded-lg hover:bg-white/90 transition-all shadow-lg mt-6">
                {isLogin ? 'Sign In' : 'Sign Up'}
              </button>
            </form>

            <p className="text-center text-white/70 mt-6 text-sm">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button 
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                  setSuccessMessage('');
                }} 
                className="text-white font-semibold hover:underline"
              >
                {isLogin ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
