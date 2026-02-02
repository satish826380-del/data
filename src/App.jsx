import React, { useState } from 'react';
import CSVUploader from './components/CSVUploader';
import { processData } from './components/DataProcessor';
import ChartsDashboard from './components/ChartsDashboard';
import InsightsPanel from './components/InsightsPanel';
import {
    User,
    RefreshCw
} from 'lucide-react';
import Papa from 'papaparse';

// Demo Data (Same as before)
const DEMO_CSV = `Date,Category,Revenue,Sales,Region
2024-01-01,Electronics,1200,45,North
2024-01-02,Clothing,800,30,East
2024-01-03,Electronics,1500,55,West
2024-01-04,Furniture,2200,20,South
2024-01-05,Electronics,1300,48,North
2024-01-06,Clothing,950,35,East
2024-01-07,Furniture,2100,18,West
2024-01-08,Electronics,1700,60,South
2024-01-09,Clothing,1100,40,North
2024-01-10,Furniture,2500,25,East
2024-01-11,Electronics,1400,50,West
2024-01-12,Clothing,1200,45,South
2024-01-13,Furniture,1800,15,North
2024-01-14,Electronics,2000,65,East
2024-01-15,Clothing,1300,50,West
2024-01-16,Furniture,2400,22,South
2024-01-17,Electronics,1600,55,North
2024-01-18,Clothing,1000,38,East
2024-01-19,Furniture,2300,21,West
2024-01-20,Electronics,1900,62,South`;

const App = () => {
    const [data, setData] = useState(null);
    const [fields, setFields] = useState(null);
    const [processedData, setProcessedData] = useState(null);
    const [error, setError] = useState(null);

    const handleDataLoaded = (parsedData, fields) => {
        setData(parsedData);
        setFields(fields);
        try {
            const processed = processData(parsedData, fields);
            if (!processed) {
                setError("Could not find relevant numeric data.");
                setProcessedData(null);
            } else {
                setProcessedData(processed);
                setError(null);
            }
        } catch (err) {
            setError("Error processing data.");
        }
    };

    const handleDemoLoad = () => {
        Papa.parse(DEMO_CSV, {
            header: true,
            dynamicTyping: true,
            skipEmptyLines: true,
            complete: (results) => {
                handleDataLoaded(results.data, results.meta.fields);
            }
        });
    };

    const handleReset = () => {
        setData(null);
        setFields(null);
        setProcessedData(null);
        setError(null);
    };

    return (
        <div className="relative flex min-h-screen p-2 md:p-4 lg:p-6 gap-4 font-sans overflow-hidden transition-all duration-700 ease-in-out">
            {/* Background Image & Effects */}
            <div className="absolute inset-0 z-0">
                <div
                    className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-100 transition-transform duration-[20s] ease-linear hover:scale-105"
                    style={{ backgroundImage: `url('/bg-abstract.png')` }}
                />
                {/* Subtle Overlays for Depth & Readability */}
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/80 via-white/50 to-purple-50/80 mix-blend-overlay" />
                <div className="absolute inset-0 bg-white/20 backdrop-blur-[1px]" />
            </div>

            {/* MAIN CONTENT AREA - Glass Card */}
            <main className="relative z-10 flex-1 bg-white/60 backdrop-blur-3xl rounded-[32px] md:rounded-[48px] shadow-[0_8px_32px_rgba(0,0,0,0.05)] border border-white/60 p-4 md:p-8 lg:p-10 flex flex-col min-w-0 max-w-full overflow-hidden transition-all duration-500">

                {/* Top Bar */}
                <div className="flex flex-col md:flex-row md:items-center justify-center mb-6 md:mb-10 gap-4 min-w-0 w-full max-w-full overflow-hidden relative">
                    <div className="min-w-0 w-full md:w-auto max-w-full overflow-hidden flex-1 md:flex-none text-center">
                        <h1 className="text-xl md:text-3xl font-extrabold text-slate-800 tracking-tight truncate overflow-hidden text-ellipsis whitespace-nowrap w-full max-w-full mx-auto drop-shadow-sm">
                            {processedData ? 'Analytics Overview' : 'Dashboard'}
                        </h1>
                        <p className="text-slate-500 text-sm font-medium mt-1 truncate overflow-hidden text-ellipsis whitespace-nowrap w-full max-w-full mx-auto">Welcome back, User</p>
                    </div>

                    <div className="flex flex-row-reverse items-center gap-3 md:gap-4 w-auto min-w-0 max-w-full shrink-0 absolute right-4 top-0">
                        <button className="w-10 h-10 bg-white/80 backdrop-blur-md rounded-full flex items-center justify-center border border-white/50 text-slate-600 hover:bg-white hover:text-indigo-600 hover:shadow-md transition-all relative shrink-0">
                            <User className="w-5 h-5" />
                        </button>
                        {processedData && (
                            <button
                                onClick={handleReset}
                                className="flex items-center gap-2 bg-white/80 backdrop-blur-md text-indigo-600 border border-white/50 px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm hover:shadow-md hover:bg-white hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0"
                            >
                                <RefreshCw className="w-4 h-4" />
                                <span className="hidden sm:inline">Reset</span>
                                <span className="sm:hidden"><RefreshCw className="w-4 h-4" /></span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Content Body */}
                <div className="flex-1 overflow-y-auto pr-2 custom-scroll min-h-0 max-w-full overflow-x-hidden">
                    {error && (
                        <div className="mb-6 bg-red-50/90 backdrop-blur-sm text-red-600 p-4 rounded-2xl border border-red-100 flex items-center gap-3 shadow-sm animate-fade-in">
                            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse shrink-0" />
                            <span className="break-words font-medium">{error}</span>
                        </div>
                    )}

                    {!processedData ? (
                        <div className="h-full flex flex-col items-center justify-center py-6 md:py-10 animate-fade-in-up">
                            <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
                                <div className="space-y-6 md:space-y-8 text-center lg:text-left relative z-10">
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50/50 border border-indigo-100 text-indigo-600 text-[11px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-md">
                                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                                        New Dashboard V3
                                    </div>
                                    <h2 className="text-4xl md:text-6xl font-black text-slate-800 leading-[1.05] tracking-tight drop-shadow-sm">
                                        Unlock insights <br className="hidden md:block" />
                                        from your <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">data.</span>
                                    </h2>
                                    <p className="text-slate-600 text-base md:text-lg leading-relaxed max-w-lg mx-auto lg:mx-0 font-medium">
                                        Transform your Excel or CSV files into stunning, interactive visualizations instantly. No code required.
                                    </p>
                                    <div className="flex gap-5 justify-center lg:justify-start pt-5">
                                        <button
                                            onClick={handleDemoLoad}
                                            className="group relative bg-slate-900 text-white px-10 md:px-14 py-5 md:py-6 rounded-[24px] font-bold shadow-2xl shadow-slate-900/40 hover:shadow-slate-900/60 transition-all hover:-translate-y-1.5 active:translate-y-0 overflow-hidden text-sm md:text-base text-center"
                                        >
                                            <span className="relative z-10 flex items-center gap-3 pl-[120px]">
                                                Load Sample Data
                                                <svg className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                                </svg>
                                            </span>
                                            <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                        </button>
                                    </div>
                                </div>

                                <div className="relative group">
                                    <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-[35px] blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                                    <div className="relative bg-white/80 backdrop-blur-xl p-6 md:p-8 rounded-[32px] shadow-2xl border border-white/60 w-full max-w-md mx-auto lg:max-w-none transform transition-all hover:scale-[1.01]">
                                        <CSVUploader onDataLoaded={handleDataLoaded} onError={setError} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6 md:space-y-8 animate-in pb-10 min-w-0 max-w-full overflow-hidden">
                            {/* Metrics Row */}
                            <InsightsPanel processedData={processedData} />

                            {/* Charts Grid */}
                            <ChartsDashboard processedData={processedData} />
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default App;
