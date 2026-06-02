import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Html5Qrcode } from 'html5-qrcode';
import { CheckCircle, XCircle, ScanLine, Loader2 } from 'lucide-react';

export default function StudentScanner() {
  const [scanState, setScanState] = useState('idle'); // idle, scanning, processing, success, error
  const [firstKey, setFirstKey] = useState(null);
  const [message, setMessage] = useState('');
  const scannerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  const startScanning = async () => {
    setScanState('scanning');
    setFirstKey(null);
    setMessage('Align the QR code within the frame to scan.');

    try {
      const html5QrCode = new Html5Qrcode("reader");
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        onScanSuccess,
        onScanFailure
      );
    } catch (err) {
      setScanState('error');
      setMessage('Failed to access camera. Please check permissions.');
    }
  };

  const onScanSuccess = async (decodedText) => {
    try {
      const payload = JSON.parse(decodedText);
      if (!payload.sessionId || !payload.key) return;

      setFirstKey(prevFirst => {
        if (!prevFirst) {
          // Captured first QR code secretly, keep UI message generic
          setMessage('Analyzing QR code pattern...');
          return payload;
        } else if (prevFirst.key !== payload.key) {
          // Captured second distinct QR code!
          if (scannerRef.current) {
            scannerRef.current.stop().then(() => {
              setScanState('processing');
              submitAttendance(prevFirst, payload);
            }).catch(console.error);
          }
          return prevFirst;
        }
        return prevFirst; // Same code, keep waiting
      });

    } catch (e) {
      // Not our JSON payload, ignore
    }
  };

  const onScanFailure = () => {
    // Ignore routine failures
  };

  const submitAttendance = async (scan1, scan2) => {
    setMessage('Submitting attendance request...');
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/attendance/mark', {
        sessionId: scan1.sessionId,
        keyA: scan1.key,
        keyB: scan2.key
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setScanState('success');
      setMessage('Attendance successfully recorded.');
    } catch (err) {
      setScanState('error');
      setMessage(err.response?.data?.message || 'Verification failed. Please try again.');
    }
  };

  return (
    <div className="bg-slate-900/60 backdrop-blur-lg border border-slate-800/50 p-6 md:p-10 rounded-2xl flex flex-col items-center shadow-2xl relative overflow-hidden">
      
      {/* Decorative tech lines */}
      <div className="absolute top-0 left-10 w-px h-full bg-gradient-to-b from-transparent via-cyan-500/20 to-transparent"></div>
      <div className="absolute top-0 right-10 w-px h-full bg-gradient-to-b from-transparent via-blue-500/20 to-transparent"></div>

      <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 mb-8 z-10 flex items-center">
        <ScanLine className="w-6 h-6 mr-3 text-cyan-400" />
        Synchronize Attendance
      </h2>

      <div className="w-full max-w-sm flex flex-col items-center z-10">
        
        {scanState === 'idle' && (
          <button 
            onClick={startScanning}
            className="group relative px-8 py-4 bg-transparent text-cyan-400 font-bold text-lg rounded-lg overflow-hidden border border-cyan-500/50 hover:border-cyan-400 transition-all w-full"
          >
            <div className="absolute inset-0 bg-cyan-500/10 group-hover:bg-cyan-500/20 transition-all"></div>
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg blur opacity-20 group-hover:opacity-40 transition-all duration-500"></div>
            <span className="relative z-10 flex justify-center items-center">
              <ScanLine className="w-5 h-5 mr-2" />
              Initialize Uplink
            </span>
          </button>
        )}

        {(scanState === 'scanning' || scanState === 'processing') && (
          <div className="w-full flex flex-col items-center">
            <div className="relative w-full max-w-[250px] aspect-square rounded-xl overflow-hidden border-2 border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.15)] bg-slate-950">
              <div id="reader" className="w-full h-full object-cover"></div>
              
              {/* Scanning Overlay Animation */}
              {scanState === 'scanning' && (
                <div className="absolute top-0 left-0 w-full h-[2px] bg-cyan-400 shadow-[0_0_10px_#22d3ee] animate-[scan_2s_ease-in-out_infinite_alternate]"></div>
              )}
            </div>
            
            <div className="mt-8 flex items-center justify-center p-4 bg-slate-950/80 border border-slate-800 rounded-lg w-full">
              {scanState === 'processing' ? (
                <Loader2 className="w-5 h-5 text-cyan-400 animate-spin mr-3" />
              ) : (
                <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse mr-3"></div>
              )}
              <p className="text-sm text-cyan-300 font-mono text-center">{message}</p>
            </div>
          </div>
        )}

        {scanState === 'success' && (
          <div className="flex flex-col items-center p-8 bg-green-950/30 border border-green-500/30 rounded-2xl w-full">
            <CheckCircle className="w-16 h-16 text-green-400 mb-4 drop-shadow-[0_0_10px_rgba(74,222,128,0.5)]" />
            <h3 className="text-xl font-bold text-green-400 mb-2">Sync Complete</h3>
            <p className="text-green-300/80 text-center text-sm">{message}</p>
            <button onClick={() => setScanState('idle')} className="mt-6 px-6 py-2 bg-green-500/20 text-green-400 rounded border border-green-500/30 hover:bg-green-500/30">
              Dismiss
            </button>
          </div>
        )}

        {scanState === 'error' && (
          <div className="flex flex-col items-center p-8 bg-red-950/30 border border-red-500/30 rounded-2xl w-full">
            <XCircle className="w-16 h-16 text-red-400 mb-4 drop-shadow-[0_0_10px_rgba(248,113,113,0.5)]" />
            <h3 className="text-xl font-bold text-red-400 mb-2">Sync Failed</h3>
            <p className="text-red-300/80 text-center text-sm">{message}</p>
            <button onClick={() => setScanState('idle')} className="mt-6 px-6 py-2 bg-red-500/20 text-red-400 rounded border border-red-500/30 hover:bg-red-500/30">
              Retry Sequence
            </button>
          </div>
        )}

      </div>
      
      <style jsx>{`
        @keyframes scan {
          0% { top: 0; }
          100% { top: 100%; }
        }
      `}</style>
    </div>
  );
}
