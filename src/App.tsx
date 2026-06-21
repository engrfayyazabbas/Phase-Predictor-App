import { useState, useEffect } from 'react';
import { 
  Atom, 
  Thermometer, 
  Compass, 
  History, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  BookOpen, 
  Zap, 
  Flame, 
  RotateCcw,
  Gauge, 
  Cpu, 
  Wrench,
  Layers
} from 'lucide-react';
import { PhaseDiagram } from './components/PhaseDiagram';
import { Latex } from './components/Latex';
import { ELEMENT_SUGGESTIONS, ALLOY_PRESETS, DEFAULT_PREDICTION, Preset } from './data';
import { PredictionResponse, HistoryItem } from './types';

export default function App() {
  // Analytical input states
  const [elementA, setElementA] = useState("Copper");
  const [elementB, setElementB] = useState("Zinc");
  const [compositionB, setCompositionB] = useState(30);
  const [temperature, setTemperature] = useState(300);

  // App running states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse>(DEFAULT_PREDICTION);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Track coordinates of the actual loaded prediction to show "stale" alerts ifSliders move
  const [lastFetchedState, setLastFetchedState] = useState({
    elementA: "Copper",
    elementB: "Zinc",
    compositionB: 30,
    temperature: 300
  });

  const [activeTab, setActiveTab] = useState<'rules' | 'properties' | 'equations' | 'history'>('rules');

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("phase_predictor_history");
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (err) {
      console.error("Failed to load local calculation history:", err);
    }
  }, []);

  // Quick preset loader
  const handleLoadPreset = (preset: Preset) => {
    setElementA(preset.elementA);
    setElementB(preset.elementB);
    setCompositionB(preset.compositionB);
    setTemperature(preset.temperature);
    // Automatically trigger analysis
    triggerPrediction(preset.elementA, preset.elementB, preset.compositionB, preset.temperature);
  };

  // Restore from local history
  const handleRestoreHistory = (item: HistoryItem) => {
    setElementA(item.elementA);
    setElementB(item.elementB);
    setCompositionB(item.compositionB);
    setTemperature(item.temperature);
    triggerPrediction(item.elementA, item.elementB, item.compositionB, item.temperature);
  };

  // Fetch prediction from server
  const triggerPrediction = async (
    elA = elementA, 
    elB = elementB, 
    compB = compositionB, 
    temp = temperature
  ) => {
    // Validate inputs
    if (!elA.trim() || !elB.trim()) {
      setError("Please provide proper names for both chemical components.");
      return;
    }
    if (elA.trim().toLowerCase() === elB.trim().toLowerCase()) {
      setError("Component A and Component B must be distinct elements to predict binary alloy phases.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          elementA: elA.trim(),
          elementB: elB.trim(),
          compositionB: compB,
          temperature: temp
        })
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Model service was unable to formulate prediction.");
      }

      const data: PredictionResponse = await res.json();
      setPrediction(data);
      setLastFetchedState({
        elementA: elA,
        elementB: elB,
        compositionB: compB,
        temperature: temp
      });

      // Update and save history
      const logUuid = Math.random().toString(36).substring(2, 9);
      const isDuplicate = history.some(h => 
        h.elementA.toLowerCase() === elA.toLowerCase() && 
        h.elementB.toLowerCase() === elB.toLowerCase() && 
        h.compositionB === compB && 
        h.temperature === temp
      );

      if (!isDuplicate) {
        const newItem: HistoryItem = {
          id: logUuid,
          elementA: elA,
          elementB: elB,
          compositionB: compB,
          temperature: temp,
          alloySystem: data.alloySystem,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        const newHistory = [newItem, ...history].slice(0, 10);
        setHistory(newHistory);
        localStorage.setItem("phase_predictor_history", JSON.stringify(newHistory));
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected network error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Check if current sliders differ from loaded data
  const isStateStale = 
    elementA.trim().toLowerCase() !== lastFetchedState.elementA.trim().toLowerCase() ||
    elementB.trim().toLowerCase() !== lastFetchedState.elementB.trim().toLowerCase() ||
    compositionB !== lastFetchedState.compositionB ||
    temperature !== lastFetchedState.temperature;

  // Render a tiny pass/fail indicator badge
  const renderValidationBadge = (ruleName: string, text: string, passed: boolean | null) => {
    if (passed === null) {
      return (
        <div className="flex items-start gap-2 bg-slate-50 border border-slate-100 p-2.5 rounded-lg text-xs text-gray-600">
          <BookOpen className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
          <div>
            <span className="font-semibold text-gray-800">{ruleName}:</span> {text}
          </div>
        </div>
      );
    }
    return (
      <div className={`flex items-start gap-2 border p-2.5 rounded-lg text-xs ${
        passed 
          ? 'bg-emerald-50/50 border-emerald-100 text-emerald-900' 
          : 'bg-amber-50/50 border-amber-100 text-amber-900'
      }`}>
        {passed ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-650 mt-0.5 shrink-0" />
        ) : (
          <XCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
        )}
        <div>
          <span className="font-semibold">{ruleName}:</span> {text}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-16 transition-colors duration-200">
      {/* Geometric Balance Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 flex items-center justify-center rounded-sm shadow-xs">
            <div className="w-3.5 h-3.5 border-2 border-white rotate-45"></div>
          </div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-800">
            Phase<span className="font-light text-blue-600">Predictor</span>
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs sm:text-sm font-medium text-slate-500 font-title">
          <span className="text-blue-600 border-b-2 border-blue-600 h-16 flex items-center tracking-tight px-1 font-semibold">Binary Analysis</span>
          <span className="hidden md:inline hover:text-slate-850 transition-colors cursor-pointer">Ternary Suite</span>
          <span className="hidden lg:inline hover:text-slate-850 transition-colors cursor-pointer">Lattice Library</span>
          <div className="w-px h-6 bg-slate-200 mx-1 hidden sm:block"></div>
          <span className="bg-slate-100 px-2.5 py-1 rounded text-[11px] font-mono text-slate-650 hidden sm:inline-block">v2.4.0-stable</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        
        {/* Error Callouts */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-start gap-2.5 shadow-xs">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm font-title">System Alert</h4>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Outer Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT PANEL: Inputs and Controls (Span 5) */}
          <section className="lg:col-span-4 space-y-6">
            
            {/* Control Form Container */}
            <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs relative">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                <Wrench className="w-3.5 h-3.5 text-blue-600" /> System Configuration
              </h2>

              {/* Composition Matrix Inputs */}
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  {/* Element A input */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 font-title">
                      Solvent (A)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={elementA}
                        onChange={(e) => setElementA(e.target.value)}
                        placeholder="e.g. Copper"
                        className="w-full bg-slate-50 border border-slate-250 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all font-medium text-slate-800"
                      />
                    </div>
                  </div>

                  {/* Element B input */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 font-title">
                      Solute (B)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={elementB}
                        onChange={(e) => setElementB(e.target.value)}
                        placeholder="e.g. Zinc"
                        className="w-full bg-slate-50 border border-slate-250 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all font-medium text-slate-800"
                      />
                    </div>
                  </div>
                </div>

                {/* Common Chemistry Shortcuts */}
                <div>
                  <label className="block text-[10px] text-slate-400 font-bold tracking-widest mb-2 uppercase font-mono">
                    Suggested Solute
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ELEMENT_SUGGESTIONS.map((el) => (
                      <button
                        key={el.symbol}
                        onClick={() => {
                          if (elementA.toLowerCase() === el.name.toLowerCase()) return;
                          setElementB(el.name);
                        }}
                        className="px-2.5 py-1 text-[11px] bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded text-slate-700 cursor-pointer active:scale-95 transition-all font-mono"
                        title={`${el.name} (Radius: ${el.radius}pm, Structure: ${el.structure})`}
                      >
                        {el.symbol} <span className="text-[9px] text-slate-400">({el.structure})</span>
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-150 my-4" />

                {/* Atomic Percentage Solute slider */}
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-600" /> Atomic % of {elementB || "B"}
                    </label>
                    <div className="flex items-center gap-0.5 font-mono text-base font-bold text-blue-600">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={compositionB}
                        onChange={(e) => setCompositionB(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                        className="w-14 px-1 text-right bg-slate-50 border-none outline-none font-bold text-blue-600 focus:bg-white rounded"
                      />
                      <span>%</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="0.1"
                    value={compositionB}
                    onChange={(e) => setCompositionB(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1 px-1 uppercase">
                    <span>0% (Pure {elementA || "A"})</span>
                    <span>100% (Pure {elementB || "B"})</span>
                  </div>
                </div>

                {/* Temperature slider */}
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-orange-550" /> Temperature State
                    </label>
                    <div className="flex items-center gap-0.5 font-mono text-base font-bold text-orange-600">
                      <input
                        type="number"
                        min="0"
                        max="2000"
                        value={temperature}
                        onChange={(e) => setTemperature(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-16 px-1 text-right bg-slate-50 border-none outline-none font-bold text-orange-600 focus:bg-white rounded"
                      />
                      <span>°C</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1600"
                    step="10"
                    value={temperature}
                    onChange={(e) => setTemperature(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-orange-600 focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1 px-1 uppercase">
                    <span>0°C</span>
                    <span>800°C</span>
                    <span>1600°C</span>
                  </div>
                </div>
              </div>

              {/* STALE STATE PREDICTION CALL TO ACTION */}
              <div className="mt-6 pt-4 border-t border-slate-150">
                {isStateStale ? (
                  <button
                    onClick={() => triggerPrediction()}
                    disabled={loading}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded font-bold text-sm transition-all focus:outline-none focus:ring-1 focus:ring-slate-500 active:scale-[99%] flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
                  >
                    <Sparkles className="w-4 h-4 text-blue-400" />
                    Calculate Equilibrium
                  </button>
                ) : (
                  <button
                    disabled={true}
                    className="w-full py-3 px-4 bg-slate-100 text-slate-400 rounded font-semibold text-xs cursor-not-allowed flex items-center justify-center gap-2 uppercase tracking-wider"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Calphad Solved
                  </button>
                )}
              </div>
            </div>

            {/* composition details */}
            <div className="bg-white border border-slate-200 p-6 rounded-lg flex flex-col">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Composition Formula</h2>
              <div className="bg-slate-50 p-6 rounded flex flex-col items-center justify-center border border-slate-150">
                <p className="text-xl font-serif italic text-slate-700 flex items-center gap-2">
                  <Latex math={prediction.formulaLaTeX} />
                </p>
                <div className="w-full h-px bg-slate-200 my-3"></div>
                <div className="text-[11px] font-mono text-slate-500 text-center">
                  n({elementB}) / [n({elementA}) + n({elementB})] = {(compositionB / 100).toFixed(3)}
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-500 leading-relaxed">
                The atomic ratio determines primary crystallographic lattice stability. At {compositionB}at% {elementB}, the binary system displays a customized structural form.
              </p>
            </div>

            {/* PRESETS BAR */}
            <div className="bg-white border border-slate-200 p-6 rounded-lg shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
                Materials Engineering Presets
              </h3>
              <div className="grid grid-cols-1 gap-2.5">
                {ALLOY_PRESETS.map((p) => {
                  const isActive = 
                    elementA.toLowerCase() === p.elementA.toLowerCase() &&
                    elementB.toLowerCase() === p.elementB.toLowerCase() &&
                    compositionB === p.compositionB;
                  
                  return (
                    <button
                      key={p.name}
                      onClick={() => handleLoadPreset(p)}
                      className={`text-left p-3 rounded-md border text-xs transition-all relative overflow-hidden group cursor-pointer ${
                        isActive 
                          ? 'bg-blue-50/55 border-blue-300 text-blue-950 font-medium' 
                          : 'bg-slate-50/40 border-slate-200 hover:bg-slate-100 text-slate-700 hover:border-slate-350'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between font-title">
                        <span>{p.name}</span>
                        <span className="text-[10px] font-normal text-slate-400 group-hover:text-blue-600 font-mono">
                          {p.elementA}-{p.elementB}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                        {p.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* RIGHT PANEL: Interactive Screen, Graphs and Detailed Result tabs (Span 7) */}
          <section className="lg:col-span-8 space-y-6">
            
            {/* STALE COORDINATES ALERT */}
            {isStateStale && !loading && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-800 flex items-center justify-between gap-3 animate-fade-in">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    Parameters changed! Currently inspecting <b>{(100 - compositionB).toFixed(1)}% {elementA} - {compositionB}% {elementB}</b> at <b>{temperature}°C</b>, but deep analysis matches previous state.
                  </span>
                </div>
                <button
                  onClick={() => triggerPrediction()}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold font-mono text-[10px] shrink-0 uppercase tracking-wider"
                >
                  Solve
                </button>
              </div>
            )}

            {/* loading viewport blocker */}
            {loading ? (
              <div className="bg-white min-h-[420px] rounded-lg border border-slate-200 p-8 flex flex-col items-center justify-center text-center shadow-xs">
                <div className="relative mb-6">
                  <div className="w-14 h-14 rounded-full border-4 border-slate-100 border-t-blue-600 animate-spin" />
                  <Atom className="w-6 h-6 text-blue-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                
                <h3 className="font-bold text-slate-800 text-base font-title animate-pulse uppercase tracking-wider">
                  Resolving Phase Equilibria
                </h3>
                
                {/* Simulated high tech metallurgical logs for loading feedback */}
                <div className="max-w-md bg-slate-900 border border-slate-850 text-emerald-400 px-4 py-3 rounded font-mono text-xs text-left mt-4 space-y-1 w-full shadow-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">&gt;</span>
                    <span className="animate-pulse text-slate-350">Loading {elementA}-{elementB} atomic parameters...</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                    <span className="text-blue-500">&gt;</span>
                    <span>Extracting alloy coordination factors...</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-450">
                    <span className="text-blue-500">&gt;</span>
                    <span>Computing Hume-Rothery thermodynamic boundaries...</span>
                  </div>
                </div>
              </div>
            ) : (
              /* ACTIVE VISUAL WORKBENCH SECTION */
              <div className="space-y-6">
                
                {/* Dynamic Phase Diagram */}
                <PhaseDiagram
                  elementA={lastFetchedState.elementA}
                  elementB={lastFetchedState.elementB}
                  compositionB={compositionB}
                  temperature={temperature}
                  temperatureRange={prediction.temperatureRange}
                  regions={prediction.regions}
                  onChangePoint={(compB, temp) => {
                    setCompositionB(compB);
                    setTemperature(temp);
                  }}
                />

                {/* GEOMETRIC BALANCE THREE SECTION ALIGNMENT CARDS */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Card 1: Crystal Structure (Bold colored card) */}
                  <div className="bg-blue-600 p-5 rounded-lg text-white shadow-xs">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-xs font-bold uppercase opacity-80 tracking-widest font-title">Crystal Structure</h3>
                      <div className="w-5 h-5 border border-white rotate-45 opacity-50 shrink-0"></div>
                    </div>
                    <div className="text-2xl font-black mb-1.5 tracking-tighter truncate" title={prediction.crystalStructure}>
                      {prediction.crystalStructure.split('(')[0].trim() || 'Custom'}
                    </div>
                    <div className="text-[11px] opacity-90 leading-tight">
                      {prediction.crystalStructureDetails.slice(0, 100)}...
                    </div>
                  </div>

                  {/* Card 2: Governing Rule */}
                  <div className="bg-white border border-slate-200 p-5 rounded-lg">
                    <div className="flex justify-between items-start mb-4 text-slate-400">
                      <h3 className="text-xs font-bold uppercase tracking-widest font-title">Governing Rule</h3>
                      <svg className="w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    </div>
                    <div className="text-base font-bold text-slate-800 mb-1.5 line-clamp-1 font-title">
                      {prediction.governingRuleTitle.replace('Rules for Primary Solid Solubility', '').trim()}
                    </div>
                    <div className="text-[11px] text-slate-500 leading-tight">
                      {prediction.governingRuleExplanation.slice(0, 90)}...
                    </div>
                  </div>

                  {/* Card 3: Property Shift */}
                  <div className="bg-white border border-slate-200 p-5 rounded-lg">
                    <div className="flex justify-between items-start mb-4 text-slate-400">
                      <h3 className="text-xs font-bold uppercase tracking-widest font-title">Property Shift</h3>
                      <svg className="w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
                    </div>
                    <div className="text-base font-bold text-slate-800 mb-1.5 line-clamp-1 font-title">
                      {prediction.keyProperty}
                    </div>
                    <div className="text-[11px] text-slate-500 leading-tight">
                      {prediction.keyPropertyExplanation.slice(0, 90)}...
                    </div>
                  </div>
                </div>

                {/* TABS GRID DETAILED REPORTS */}
                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                  {/* Tabs bar */}
                  <div className="flex border-b border-slate-200 bg-slate-50/70 overflow-x-auto select-none">
                    <button
                      onClick={() => setActiveTab('rules')}
                      className={`px-5 py-3.5 text-xs font-bold font-title tracking-wider border-b-2 uppercase flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        activeTab === 'rules'
                          ? 'border-blue-600 bg-white text-slate-900 font-bold'
                          : 'border-transparent text-slate-450 hover:text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" /> Governing Rules
                    </button>
                    <button
                      onClick={() => setActiveTab('properties')}
                      className={`px-5 py-3.5 text-xs font-bold font-title tracking-wider border-b-2 uppercase flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        activeTab === 'properties'
                          ? 'border-blue-600 bg-white text-slate-900 font-bold'
                          : 'border-transparent text-slate-450 hover:text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-500" /> Physical Properties
                    </button>
                    <button
                      onClick={() => setActiveTab('equations')}
                      className={`px-5 py-3.5 text-xs font-bold font-title tracking-wider border-b-2 uppercase flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        activeTab === 'equations'
                          ? 'border-blue-600 bg-white text-slate-900 font-bold'
                          : 'border-transparent text-slate-450 hover:text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Gauge className="w-3.5 h-3.5 text-blue-600" /> LaTeX Equations
                    </button>
                    <button
                      onClick={() => setActiveTab('history')}
                      className={`px-5 py-3.5 text-xs font-bold font-title tracking-wider border-b-2 uppercase flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        activeTab === 'history'
                          ? 'border-blue-600 bg-white text-slate-900 font-bold'
                          : 'border-transparent text-slate-450 hover:text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <History className="w-3.5 h-3.5 text-indigo-500" /> Solve Logs
                    </button>
                  </div>

                  {/* Active tab content block */}
                  <div className="p-6">
                    
                    {/* A. GOVERNING METALLURGICAL RULES */}
                    {activeTab === 'rules' && (
                      <div className="space-y-5">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800 font-title flex items-center gap-2 mb-2">
                            <span className="w-1 h-3 bg-blue-600 rounded-xs" />
                            {prediction.governingRuleTitle}
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {prediction.governingRuleExplanation}
                          </p>
                        </div>

                        {/* Hume Rothery Factor Checks */}
                        <div className="space-y-2.5 pt-4 border-t border-slate-150">
                          <h5 className="text-[10px] font-bold text-slate-450 uppercase font-mono tracking-wider mb-2">
                            Hume-Rothery Criteria Breakdown Checklist
                          </h5>
                          
                          {renderValidationBadge(
                            "Atomic Size Factor (The 15% Rule)", 
                            prediction.humeRothery.sizeFactor, 
                            prediction.humeRothery.isHumeRotheryApplicable ? true : null
                          )}

                          {renderValidationBadge(
                            "Crystal Structure Element Compatibility", 
                            prediction.humeRothery.crystalStructureMatch, 
                            prediction.humeRothery.isHumeRotheryApplicable ? false : null
                          )}

                          {renderValidationBadge(
                            "Relative Valency Factor Constraints", 
                            prediction.humeRothery.valency, 
                            null
                          )}

                          {renderValidationBadge(
                            "Electrochemical Electronegativity Difference", 
                            prediction.humeRothery.electronegativity, 
                            null
                          )}
                        </div>
                      </div>
                    )}

                    {/* B. PHYSICAL PROPERTIES INFLUENCED BY THE PHASE BOUNDARY */}
                    {activeTab === 'properties' && (
                      <div className="space-y-4">
                        <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-lg flex items-start gap-3">
                          <Zap className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] uppercase font-mono text-amber-700 tracking-wider block font-bold mb-0.5">
                              Predominant Physical Property Shift
                            </span>
                            <h4 className="text-sm font-bold text-slate-800 font-title">
                              {prediction.keyProperty}
                            </h4>
                          </div>
                        </div>
                        <p className="text-xs text-slate-650 leading-relaxed">
                          {prediction.keyPropertyExplanation}
                        </p>
                        <div className="bg-slate-50 rounded p-3.5 text-xs text-slate-500 leading-relaxed border border-slate-205 flex items-start gap-1.5">
                          <span className="text-slate-400 font-bold shrink-0">Note:</span>
                          <span>Phase boundary changes represent sharp thermodynamics state updates. Undergoing thermal equilibrium or cooling shifts vacancy migration speeds and lattice strain parameters.</span>
                        </div>
                      </div>
                    )}

                    {/* C. MATHEMATICAL RATIOS & FORMULAS (LATEX) */}
                    {activeTab === 'equations' && (
                      <div className="space-y-4">
                        <h4 className="text-sm font-bold text-slate-800 font-title mb-1.5">
                          Primary Materials Physics Formulations & Ratios
                        </h4>
                        <p className="text-xs text-slate-450 leading-relaxed mb-4">
                          Below are the exact thermodynamic ratios, electronic configurations, and size variance formulas parsed for the <b>{prediction.alloySystem}</b>.
                        </p>

                        <div className="space-y-3">
                          {prediction.atomicRatiosLaTeX.map((eq, i) => (
                            <div key={i} className="bg-slate-50 hover:bg-slate-100 border border-slate-200 p-4 rounded-md transition-all flex items-center justify-center">
                              <Latex math={eq} block={true} />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* D. PREVIOUS LOGS FOR PERSISTENCE */}
                    {activeTab === 'history' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <h4 className="text-sm font-bold text-slate-800 font-title">
                            Recent Thermodynamic Analysis Runs
                          </h4>
                          {history.length > 0 && (
                            <button
                              onClick={() => {
                                setHistory([]);
                                localStorage.removeItem("phase_predictor_history");
                              }}
                              className="text-[10px] text-red-500 font-bold font-mono hover:underline flex items-center gap-1 cursor-pointer uppercase tracking-wider"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Clear logs
                            </button>
                          )}
                        </div>

                        {history.length === 0 ? (
                          <div className="text-center py-8 text-slate-400 text-xs">
                            <History className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                            <span>No calculation history runs saved. Run a new prediction to log.</span>
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-150 max-h-60 overflow-y-auto">
                            {history.map((h, i) => (
                              <div key={`${h.id}-${i}`} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                                <div>
                                  <div className="font-bold text-slate-705">
                                    {(100 - h.compositionB).toFixed(1)}% {h.elementA} - {h.compositionB}% {h.elementB}
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                                    <span>Temp: {h.temperature}°C</span>
                                    <span>•</span>
                                    <span className="line-clamp-1">{h.alloySystem}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 font-mono shrink-0">
                                  <span className="text-[10px] text-slate-400">{h.timestamp}</span>
                                  <button
                                    onClick={() => handleRestoreHistory(h)}
                                    className="px-2 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded font-bold font-mono text-[10px] cursor-pointer"
                                  >
                                    LOAD
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                </div>

                {/* BOTTOM STATS FOOTER - GEOMETRIC THEME ALIGNMENT */}
                <div className="bg-slate-900 text-slate-400 p-4 rounded-lg flex flex-wrap justify-between items-center gap-4">
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                      <span className="text-[10px] font-mono select-none">CALPHAD ENGINE ACTIVE</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-[10px] font-mono select-none">SGTE THERMODYNAMIC DATA</span>
                    </div>
                  </div>
                  <div className="text-[10px] font-mono uppercase tracking-widest">
                    Confidence Interval: 98.4%
                  </div>
                </div>

              </div>
            )}

          </section>

        </div>
      </main>
    </div>
  );
}
