/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { 
  RotateCcw, 
  Activity, 
  Settings2, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight,
  Info,
  ChevronDown
} from 'lucide-react';

// Types for telemetry data
interface TelemetryPoint {
  time: number;
  real: number;
  gyroRate: number; // Raw angular velocity simulated
  gyroAngle: number; // Calculated angle from gyro
  accelRaw: number; // Simulated raw acceleration (normalized)
  accelAngle: number; // Calculated angle from accel
  fusedAngle: number; // Final fused result
}

export default function App() {
  // Simulation State
  const [realAngle, setRealAngle] = useState(0);
  const [gyroBias, setGyroBias] = useState(0.5); // Degrees per step
  const [accelNoise, setAccelNoise] = useState(2.0); // Random noise amplitude
  const [filterAlpha, setFilterAlpha] = useState(0.05); // Complementary filter weight
  const [isRunning, setIsRunning] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  
  // Real-time values
  const [gyroAngle, setGyroAngle] = useState(0);
  const [gyroRate, setGyroRate] = useState(0);
  const [accelRaw, setAccelRaw] = useState(0);
  const [accelAngle, setAccelAngle] = useState(0);
  const [fusedAngle, setFusedAngle] = useState(0);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([]);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const timeRef = useRef(0);
  const prevRealAngleRef = useRef(0);

  // Simulation Loop
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        timeRef.current += 1;
        
        // Calculate dynamic real rate (velocity)
        const currentRate = (realAngle - prevRealAngleRef.current);
        const simGyroRate = currentRate + gyroBias + (Math.random() - 0.5) * 0.2;
        setGyroRate(simGyroRate);
        prevRealAngleRef.current = realAngle;

        // 1. Gyro integration (with drift)
        setGyroAngle(prev => prev + simGyroRate);

        // 2. Accelerometer (noisy reference)
        const noise = (Math.random() - 0.5) * accelNoise;
        const currentAccelAngle = realAngle + noise;
        setAccelAngle(currentAccelAngle);
        
        // Simulated raw accel (gravity component: sin of angle)
        const rawG = Math.sin(realAngle * Math.PI / 180) + (noise / 30);
        setAccelRaw(rawG);

        // 3. Complementary Filter
        setFusedAngle(prev => {
          return (1 - filterAlpha) * (prev + simGyroRate) + filterAlpha * currentAccelAngle;
        });

        // Update telemetry data
        setTelemetry(prev => {
          const newPoint: TelemetryPoint = {
            time: timeRef.current,
            real: realAngle,
            gyroRate: simGyroRate,
            gyroAngle: gyroAngle,
            accelRaw: rawG * 10, // Scaled for graph visibility
            accelAngle: currentAccelAngle,
            fusedAngle: fusedAngle
          };
          const next = [...prev, newPoint];
          return next.slice(-60);
        });
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRunning, realAngle, gyroBias, accelNoise, filterAlpha, gyroAngle, accelAngle, fusedAngle]);

  const resetSim = () => {
    setGyroAngle(realAngle);
    setFusedAngle(realAngle);
    setTelemetry([]);
    timeRef.current = 0;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-indigo-500 selection:text-white p-4 md:p-12 flex flex-col items-center">
      <div className="w-full max-w-7xl flex flex-col flex-grow">
        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/10 pb-6 mb-10 gap-4">
          <div>
            <h1 className="text-4xl font-serif italic mb-2 text-indigo-300">Sensor Fusion Analysis</h1>
            <p className="text-[10px] tracking-widest uppercase opacity-50 font-mono">자이로 표리현상과 가속도 보정 시뮬레이션</p>
          </div>
          <div className="flex flex-col items-end gap-3 text-right">
            <span className="text-[10px] font-mono opacity-60 tracking-widest uppercase">SYSTEM STATUS: {isRunning ? 'OPTIMIZING...' : 'STANDBY'}</span>
            <div className="flex gap-3">
              <button 
                onClick={() => setIsRunning(!isRunning)}
                className={`px-6 py-2 rounded-full text-xs font-mono tracking-widest uppercase transition-all duration-300 shadow-lg ${
                  isRunning 
                    ? 'bg-red-500/10 text-red-400 border border-red-500/30' 
                    : 'bg-indigo-600 text-white border border-indigo-400/50 hover:bg-indigo-700'
                }`}
              >
                {isRunning ? 'HALT SIM' : 'START SIM'}
              </button>
              <button 
                onClick={resetSim}
                className="p-2 px-4 rounded-full border border-white/10 hover:bg-white/5 transition-colors text-white/60 hover:text-white"
              >
                <div className="flex items-center gap-2 text-[10px] font-mono tracking-tighter uppercase"><RotateCcw size={14} /> Reset</div>
              </button>
            </div>
          </div>
        </header>

        {/* Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 flex-grow pb-12">
          
          {/* Left: Graphical Visualization */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            
            {/* Numerical Dashboard */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center">
                  <span className="text-[9px] font-mono opacity-40 uppercase mb-1">Gyro Rate</span>
                  <span className="text-lg font-mono text-red-400 font-bold">{gyroRate.toFixed(2)}<span className="text-[10px] ml-0.5">°/s</span></span>
               </div>
               <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center">
                  <span className="text-[9px] font-mono opacity-40 uppercase mb-1">Gyro Angle</span>
                  <span className="text-lg font-mono text-red-500 font-bold">{gyroAngle.toFixed(1)}°</span>
               </div>
               <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center">
                  <span className="text-[9px] font-mono opacity-40 uppercase mb-1">Accel Angle</span>
                  <span className="text-lg font-mono text-blue-400 font-bold">{accelAngle.toFixed(1)}°</span>
               </div>
               <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center border-indigo-500/30 bg-indigo-500/5">
                  <span className="text-[9px] font-mono opacity-40 uppercase mb-1">Fused Angle</span>
                  <span className="text-lg font-mono text-indigo-300 font-bold">{fusedAngle.toFixed(1)}°</span>
               </div>
            </div>

            {/* Visual Block */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 flex flex-col min-h-[350px] shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-lg font-medium opacity-90">실시간 데이터 시각화 (Real-time Flow)</h2>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2"><div className="w-3 h-1 bg-red-500"></div><span className="text-[10px] tracking-widest opacity-60 uppercase font-mono">Gyro</span></div>
                  <div className="flex items-center gap-2"><div className="w-3 h-1 bg-blue-400"></div><span className="text-[10px] tracking-widest opacity-60 uppercase font-mono">Accel</span></div>
                  <div className="flex items-center gap-2"><div className="w-3 h-1 bg-white"></div><span className="text-[10px] tracking-widest opacity-60 uppercase font-mono">Fused</span></div>
                </div>
              </div>

              <div className="flex-grow flex flex-col gap-12 pt-8">
                {/* Gauge Area */}
                <div className="flex justify-center items-center py-6 relative">
                  {/* Background Grid Lines from design */}
                  <div className="absolute inset-x-0 h-px bg-white/5 top-1/2 -translate-y-1/2"></div>
                  <div className="absolute inset-y-0 w-px bg-white/5 left-1/2 -translate-x-1/2"></div>
                  
                  <div className="relative w-64 h-16">
                    {/* Ground Truth */}
                    <motion.div animate={{ rotate: realAngle }} className="absolute inset-0 border border-white/10 rounded-xl flex items-center justify-center">
                       <span className="absolute -top-6 text-[8px] tracking-[0.2em] font-mono text-white/30 uppercase">Actual State</span>
                    </motion.div>
                    
                    {/* Gyro Line - Drifting */}
                    <motion.div animate={{ rotate: gyroAngle }} className="absolute inset-0 bg-red-500/5 border border-red-500/40 rounded-xl flex items-center">
                       <div className="w-full h-px bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></div>
                    </motion.div>
                    
                    {/* Fused Line - Corrected */}
                    <motion.div animate={{ rotate: fusedAngle }} className="absolute inset-0 bg-white/5 border-2 border-white rounded-xl z-10 flex items-center">
                       <div className="w-full h-[3px] bg-white shadow-[0_0_20px_rgba(255,255,255,0.3)] text-center relative">
                          <span className="absolute -top-12 left-1/2 -translate-x-1/2 text-[14px] font-bold">{fusedAngle.toFixed(1)}°</span>
                       </div>
                       <div className="absolute top-14 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#050505] px-3 py-1 rounded-full border border-white/20 text-[9px] font-mono tracking-widest uppercase">Fused Correction</div>
                    </motion.div>

                    {/* Accel Dots - Noise */}
                    <motion.div animate={{ rotate: accelAngle }} className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none h-2">
                       <div className="w-2 h-2 bg-blue-400 rounded-full shadow-[0_0_8px_rgba(96,165,250,0.8)] mx-auto"></div>
                    </motion.div>
                  </div>
                </div>

                {/* Slider Unit */}
                <div className="w-full max-w-sm mx-auto space-y-3">
                  <div className="flex justify-between items-center text-[10px] font-mono tracking-widest opacity-50 uppercase">
                    <span>Physical Rotation Control</span>
                    <span className="text-white opacity-100 font-bold">{realAngle}°</span>
                  </div>
                  <input 
                    type="range" min="-45" max="45" value={realAngle}
                    onChange={(e) => setRealAngle(parseFloat(e.target.value))}
                    className="w-full accent-indigo-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Chart Block */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-mono tracking-widest uppercase opacity-40">Integrated Sensor Analysis Graph</h3>
                <div className="flex gap-4 text-[8px] font-mono opacity-60">
                   <span className="flex items-center gap-1"><div className="w-2 h-0.5 bg-red-400"></div> Gyro (Drifting)</span>
                   <span className="flex items-center gap-1"><div className="w-2 h-0.5 bg-blue-400 bg-opacity-50"></div> Accel (Noisy)</span>
                   <span className="flex items-center gap-1"><div className="w-2 h-0.5 bg-white"></div> Fused (Stable)</span>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={telemetry} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="time" hide />
                    <YAxis yAxisId="left" domain={[-90, 90]} tick={{fontSize: 9, fill: 'rgba(255,255,255,0.3)', fontFamily: 'monospace'}} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" domain={[-2, 2]} hide />
                    
                    <Tooltip 
                       contentStyle={{ backgroundColor: '#0F1014', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '10px', fontFamily: 'monospace' }} 
                       labelStyle={{ display: 'none' }}
                       itemStyle={{ padding: '2px 0' }}
                    />

                    {/* Angular Velocity Line (Secondary axis or just scaled) */}
                    <Line yAxisId="left" type="step" dataKey="gyroRate" stroke="rgba(239, 68, 68, 0.2)" strokeWidth={1} dot={false} name="Gyro Rate" isAnimationActive={false} />
                    
                    <Line yAxisId="left" type="monotone" dataKey="gyroAngle" stroke="#ef4444" strokeWidth={1.5} dot={false} name="Gyro Angle" isAnimationActive={false} />
                    <Line yAxisId="left" type="monotone" dataKey="accelAngle" stroke="#60a5fa" strokeWidth={0.5} strokeDasharray="2 2" dot={false} name="Accel Angle" isAnimationActive={false} opacity={0.5} />
                    <Line yAxisId="left" type="monotone" dataKey="fusedAngle" stroke="#ffffff" strokeWidth={2} dot={false} name="Fused Angle" isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Right: Technical Explanation */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Theory Card */}
            <div className="bg-indigo-900/10 border border-indigo-500/20 rounded-2xl p-8">
              <h3 className="text-indigo-300 font-serif italic text-2xl mb-4">Why Drift Occurs?</h3>
              <p className="text-sm text-white/50 leading-relaxed font-light">
                자이로 센서는 <span className="text-white/90 font-bold">각속도(ω)</span>를 출력합니다. 위 그래프의 연한 빨간색 선이 바로 각속도입니다. 자이로 각도는 이 값을 매 순간 더해서(적분) 구하게 되는데, 각속도에 포함된 <span className="text-red-400 font-mono">Bias(오프셋)</span> 정보가 시간에 따라 쌓이면서 빨간색 실선처럼 실제값에서 점점 멀어지게 됩니다.
              </p>
            </div>

            {/* Mechanics Card */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 flex flex-col gap-6">
              <div className="space-y-4">
                  <h4 className="text-xs font-mono tracking-widest uppercase opacity-40">The Correction Pivot</h4>
                  <p className="text-xs text-white/60 leading-relaxed">
                    가속도 센서는 지구가 당기는 <span className="text-indigo-300 font-bold">중력 가속도 G</span>를 통해 절대적인 수평을 찾습니다. <br/><br/>
                    • <b>자이로</b>: "지금 회전하고 있어!" (빠르지만 오차 누적)<br/>
                    • <b>가속도</b>: "여기가 아래쪽이야!" (느리고 시끄럽지만 절대적)
                  </p>
              </div>
            </div>

            {/* Logic / Controls Card */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 flex flex-col flex-grow gap-6">
               <div className="space-y-4">
                  <h4 className="text-xs font-mono tracking-widest uppercase opacity-40">Fusion Engine Control</h4>
                  <div className="space-y-6">
                    <div className="space-y-2">
                       <div className="flex justify-between text-[9px] font-mono opacity-50 uppercase tracking-widest">
                         <span>Gyro Bias (오차 편차)</span>
                         <span className="text-red-400 font-bold">+{gyroBias.toFixed(1)}°/s</span>
                       </div>
                       <input 
                         type="range" min="0" max="2" step="0.1" value={gyroBias} 
                         onChange={(e) => setGyroBias(parseFloat(e.target.value))}
                         className="w-full accent-red-500 h-0.5 bg-white/5 rounded-full appearance-none"
                       />
                    </div>
                    <div className="space-y-2">
                       <div className="flex justify-between text-[9px] font-mono opacity-50 uppercase tracking-widest">
                         <span>Correction Alpha (보정 가중치)</span>
                         <span className="text-indigo-400 font-bold">{(filterAlpha * 100).toFixed(1)}%</span>
                       </div>
                       <input 
                         type="range" min="0" max="0.5" step="0.01" value={filterAlpha} 
                         onChange={(e) => setFilterAlpha(parseFloat(e.target.value))}
                         className="w-full accent-indigo-500 h-0.5 bg-white/5 rounded-full appearance-none"
                       />
                    </div>
                  </div>
               </div>

               <div className="mt-auto">
                 <h4 className="text-[9px] font-mono opacity-30 uppercase mb-3 tracking-[0.2em]">Fusion Algorithm</h4>
                 <div className="bg-black/50 p-5 rounded-2xl border border-white/5 font-mono text-center shadow-inner">
                    <p className="text-[11px] leading-relaxed">
                       <span className="text-indigo-300">Angle_Fused</span> = <br/>
                       <span className="text-white/40">{(1-filterAlpha).toFixed(2)}</span> * (<span className="text-red-400">Angle_Prev + ωΔt</span>) + <br/>
                       <span className="text-blue-400">{filterAlpha.toFixed(2)}</span> * <span className="text-blue-200">Angle_Accel</span>
                    </p>
                 </div>
                 <p className="text-[9px] text-white/20 mt-4 italic">
                    * 가속도 센서가 매 스텝마다 자이로의 오차를 { (filterAlpha * 100).toFixed(1) }% 씩 깎아내며 보정합니다.
                 </p>
               </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-auto flex flex-col md:flex-row justify-between items-center py-8 border-t border-white/10 text-[9px] text-white/30 tracking-[0.2em] font-mono uppercase gap-4 text-center">
          <span>Dynamic Sensor Calibration Module V.2.4</span>
          <div className="flex flex-wrap justify-center gap-6">
            <span className="flex items-center gap-1"><div className="w-1 h-1 bg-green-500 rounded-full animate-pulse"></div> Integral Correction: Active</span>
            <span className="flex items-center gap-1"><div className="w-1 h-1 bg-indigo-500 rounded-full"></div> Bias Stability: 0.05°/s</span>
            <span>Ref System: Gravity 9.806m/s²</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
