import React, { useState, useRef, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { analyzeEmotion } from './services/geminiService';
import { EmotionAnalysis, HistoryItem, EmotionType } from './types';
import EmotionBadge from './components/EmotionBadge';
import HistoryPanel from './components/HistoryPanel';

// Constants
const ANALYZE_INTERVAL_MS = 1500; // Check every 1.5 seconds

const App: React.FC = () => {
  const webcamRef = useRef<Webcam>(null);
  const [isActive, setIsActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<EmotionAnalysis | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Use a ref to track active state inside interval/timeout closures
  const activeRef = useRef(isActive);
  const processingRef = useRef(isProcessing);

  useEffect(() => {
    activeRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    processingRef.current = isProcessing;
  }, [isProcessing]);

  const captureAndAnalyze = useCallback(async () => {
    if (!webcamRef.current || !activeRef.current) return;
    
    // Prevent overlapping requests
    if (processingRef.current) return;

    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) return;

    setIsProcessing(true);
    
    try {
      const result = await analyzeEmotion(imageSrc);
      
      setCurrentAnalysis(result);
      
      if (result.emotion !== EmotionType.UNKNOWN) {
        setHistory(prev => {
           // Only add if different from last emotion or if enough time passed to avoid spamming history
           // For simplicity, we just add everything that isn't unknown
           const newItem: HistoryItem = { ...result, timestamp: Date.now() };
           const newHistory = [...prev, newItem];
           return newHistory.slice(-50); // Keep last 50
        });
      }

    } catch (error) {
      console.error("Analysis failed", error);
    } finally {
      setIsProcessing(false);
      // Schedule next capture if still active
      if (activeRef.current) {
        setTimeout(captureAndAnalyze, ANALYZE_INTERVAL_MS);
      }
    }
  }, []);

  const toggleAnalysis = () => {
    if (isActive) {
      setIsActive(false);
      setCurrentAnalysis(null);
    } else {
      setIsActive(true);
      // Kick off the loop
      setTimeout(captureAndAnalyze, 500);
    }
  };

  const handleCameraError = (error: string | DOMException) => {
      console.error("Camera Error:", error);
      setCameraError("Unable to access camera. Please ensure permissions are granted.");
      setIsActive(false);
  };

  return (
    <div className="flex h-screen bg-gray-950 overflow-hidden text-gray-100 font-sans">
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative">
        
        {/* Header */}
        <header className="absolute top-0 left-0 right-0 z-20 p-6 flex justify-between items-center pointer-events-none">
          <div className="pointer-events-auto">
             <h1 className="text-2xl font-bold tracking-tight text-white drop-shadow-lg flex items-center gap-2">
               <span className="bg-indigo-600 w-2 h-8 rounded-full"></span>
               Gemini Emotion Detector
             </h1>
             <p className="text-gray-400 text-sm mt-1">Real-time facial expression analysis</p>
          </div>
          
          <div className="pointer-events-auto flex items-center gap-4">
            <button
              onClick={toggleAnalysis}
              className={`px-6 py-2.5 rounded-full font-semibold transition-all duration-300 shadow-lg flex items-center gap-2 ${
                isActive 
                  ? "bg-red-500/90 hover:bg-red-600 text-white shadow-red-500/30" 
                  : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/30"
              }`}
            >
              {isActive ? (
                <>
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  Stop Analysis
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Start Live Camera
                </>
              )}
            </button>
          </div>
        </header>

        {/* Video Stage */}
        <div className="flex-1 flex items-center justify-center bg-black relative overflow-hidden">
            
            {cameraError ? (
                <div className="text-center p-8 bg-gray-900 rounded-xl border border-red-500/20 max-w-md">
                    <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    <h3 className="text-xl font-bold text-white mb-2">Camera Access Error</h3>
                    <p className="text-gray-400">{cameraError}</p>
                </div>
            ) : (
                 <div className="relative w-full h-full">
                    <Webcam
                        audio={false}
                        ref={webcamRef}
                        screenshotFormat="image/jpeg"
                        videoConstraints={{
                            facingMode: "user",
                            aspectRatio: 16/9,
                            width: { ideal: 1920 },
                            height: { ideal: 1080 }
                        }}
                        onUserMediaError={handleCameraError}
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                    
                    {/* Gradient Overlay for text readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

                    {/* HUD Elements */}
                    {!isActive && !cameraError && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="bg-black/40 backdrop-blur-sm p-6 rounded-2xl border border-white/10 text-center">
                                <p className="text-xl font-medium text-white/80">Press Start to begin detection</p>
                            </div>
                        </div>
                    )}

                    {/* Emotion Result Overlay */}
                    {isActive && (
                        <EmotionBadge analysis={currentAnalysis} loading={isProcessing && !currentAnalysis} />
                    )}
                 </div>
            )}
        </div>
      </div>

      {/* Sidebar - Hidden on mobile, shown on md+ */}
      <div className="hidden md:block h-full border-l border-gray-800 bg-gray-900 z-30 shadow-xl">
        <HistoryPanel history={history} />
      </div>

    </div>
  );
};

export default App;
