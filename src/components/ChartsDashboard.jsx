import React, { useState } from 'react';
import {
    BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area,
    LineChart, Line, RadialBarChart, RadialBar, ComposedChart
} from 'recharts';
import { MoreHorizontal } from 'lucide-react';

const COLORS = ['#4C51BF', '#ED8936', '#38B2AC', '#9F7AEA', '#F56565', '#ECC94B'];

// Custom tick formatter for better number display
const formatNumber = (value) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
    return value;
};

// Custom XAxis tick component to handle long labels
const CustomizedXAxisTick = ({ x, y, payload, angle = 0, textAnchor = 'middle' }) => {
    if (!payload || !payload.value) return null;

    // Format date if it's a date string
    const formatValue = (value) => {
        try {
            const date = new Date(value);
            if (!isNaN(date)) {
                return date.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                });
            }
            return String(value);
        } catch (e) {
            return String(value);
        }
    };

    const displayValue = formatValue(payload.value);

    return (
        <g transform={`translate(${x},${y})`}>
            <text
                x={0}
                y={0}
                dy={16}
                textAnchor={textAnchor}
                fill="#666"
                transform={`rotate(${angle})`}
                style={{
                    fontSize: '0.7rem',
                    fontFamily: 'sans-serif',
                }}
            >
                {displayValue.length > 10 ? `${displayValue.substring(0, 8)}...` : displayValue}
            </text>
        </g>
    );
};

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white/95 backdrop-blur-md p-4 rounded-xl shadow-xl border border-slate-100 z-50 max-w-[250px] break-words">
                <p className="text-slate-500 text-xs font-bold mb-2 uppercase tracking-wide break-words line-clamp-2" title={String(label)}>
                    {String(label).length > 40 ? `${String(label).substring(0, 37)}...` : label}
                </p>
                <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1 custom-scroll">
                    {payload.map((entry, index) => (
                        <div key={index} className="flex items-start gap-3 text-sm">
                            <div className="w-2 rounded-full h-2 mt-1.5 flex-shrink-0" style={{ backgroundColor: entry.color }} />
                            <div className="min-w-0">
                                <p className="text-slate-600 font-medium truncate" title={entry.name}>
                                    {entry.name}:
                                </p>
                                <p className="font-bold text-slate-800 break-words">
                                    {typeof entry.value === 'number'
                                        ? entry.value.toLocaleString(undefined, { maximumFractionDigits: 0 })
                                        : String(entry.value).length > 50
                                            ? `${String(entry.value).substring(0, 47)}...`
                                            : entry.value}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

const NoDataPlaceholder = ({ message }) => (
    <div className="flex flex-col items-center justify-center h-full w-full p-6 text-center opacity-60">
        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
            <MoreHorizontal className="w-6 h-6 text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-500">{message || 'No data available'}</p>
    </div>
);

const ChartsDashboard = ({ processedData }) => {
    const { aggregations, timeSeries, numericColumns, categoricalColumns, mainMetric } = processedData;
    const [activeMetric, setActiveMetric] = useState(mainMetric);
    // Use the first available category if the active one isn't valid anymore
    const safeCategory = categoricalColumns.includes(activeMetric) ? activeMetric : (categoricalColumns[0] || ''); // Bug fix: activeMetric isn't always a category
    const [activeCategoryState, setActiveCategoryState] = useState(categoricalColumns[0] || '');

    // Sync active category state if columns change
    const activeCategory = categoricalColumns.includes(activeCategoryState) ? activeCategoryState : (categoricalColumns[0] || '');

    const safeMetric = numericColumns.includes(activeMetric) ? activeMetric : (numericColumns[0] || '');

    // Fallback if no category exists
    const pieData = (activeCategory && aggregations[activeCategory] && aggregations[activeCategory][safeMetric])
        ? aggregations[activeCategory][safeMetric]
        : [];

    const topItems = pieData.slice(0, 30); // Top 30 for list
    const chartData = pieData.slice(0, 30); // Top 30 for chart

    return (
        <div className="space-y-6">

            {/* ROW 1: Main Trend + Radial Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Chart */}
                <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-[32px] shadow-sm border border-slate-100/50 flex flex-col min-w-0 max-w-full overflow-hidden">
                    <div className="flex flex-wrap items-center justify-center gap-3 mb-4 sm:mb-6 min-w-0 max-w-full">
                        <div className="min-w-0 flex-1 overflow-hidden text-center">
                            <h3 className="text-base sm:text-lg font-bold text-slate-800 truncate overflow-hidden text-ellipsis whitespace-nowrap text-center">Performance Trend</h3>
                            <p className="text-xs text-slate-400 mt-0.5 truncate overflow-hidden text-ellipsis whitespace-nowrap text-center" title={`Timeline analysis for ${safeMetric}`}>
                                Timeline analysis for <span className="text-[#4C51BF] font-semibold truncate">{safeMetric}</span>
                            </p>
                        </div>
                        <select
                            value={safeMetric}
                            onChange={(e) => setActiveMetric(e.target.value)}
                            className="bg-slate-50 text-slate-600 text-xs font-bold rounded-lg px-3 py-1.5 sm:py-2 outline-none border border-slate-200 cursor-pointer max-w-[140px] sm:max-w-[180px] truncate overflow-hidden text-ellipsis hover:border-indigo-300 focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 transition-colors shrink-0"
                            title={`Select metric (${safeMetric})`}
                        >
                            {numericColumns.map(c => (
                                <option key={c} value={c} className="truncate">
                                    {c.length > 20 ? `${c.substring(0, 18)}...` : c}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 min-h-[200px] sm:min-h-[250px] w-full min-w-0 -ml-2 pr-2 relative">
                        {timeSeries && timeSeries.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={timeSeries} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorMain" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#4C51BF" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#4C51BF" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis
                                        dataKey="date"
                                        tick={{ fontSize: 10, fill: '#94a3b8' }}
                                        minTickGap={30}
                                        tickFormatter={(val) => {
                                            if (!val) return '';
                                            return val.length > 10 ? val.substring(0, 10) : val;
                                        }}
                                    />
                                    <YAxis
                                        stroke="#94a3b8"
                                        fontSize="0.7rem"
                                        axisLine={false}
                                        tickLine={false}
                                        tickFormatter={formatNumber}
                                        width={40}
                                        tickMargin={8}
                                    />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Area type="monotone" dataKey="value" stroke="#4C51BF" strokeWidth={3} fill="url(#colorMain)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <NoDataPlaceholder message="No time-series data found" />
                        )}
                    </div>
                </div>

                {/* Right Column: Donut */}
                <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-[32px] shadow-sm border border-slate-100/50 flex flex-col min-w-0 max-w-full overflow-hidden">
                    <div className="flex justify-center items-center mb-4 gap-2 min-w-0 max-w-full relative">
                        <h3 className="text-base sm:text-lg font-bold text-slate-800 truncate overflow-hidden text-ellipsis whitespace-nowrap text-center">Distribution</h3>
                    </div>
                    <div className="flex-1 min-h-[200px] relative w-full min-w-0">
                        {pieData && pieData.length > 0 ? (
                            <>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={pieData}
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={4}
                                            dataKey="value"
                                            cornerRadius={4}
                                        >
                                            {pieData.map((e, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />)}
                                        </Pie>
                                        <Tooltip content={<CustomTooltip />} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none flex-col p-4 text-center">
                                    <span className="text-xl sm:text-2xl font-bold text-slate-700 truncate w-full" title={String(pieData.length)}>
                                        {pieData.length}
                                    </span>
                                    <span className="text-[0.65rem] sm:text-xs text-slate-400 uppercase tracking-widest truncate w-full">
                                        Segments
                                    </span>
                                </div>
                            </>
                        ) : (
                            <NoDataPlaceholder message="No categorical columns found" />
                        )}
                    </div>
                </div>
            </div>

            {/* ROW 2: Bar Comparison & List */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-6">
                {/* Comparisons - NOW CATEGORICAL */}
                <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-[32px] shadow-sm border border-slate-100/50 min-w-0 max-w-full overflow-hidden">
                    <div className="flex flex-wrap items-center justify-center gap-3 mb-4 sm:mb-6 min-w-0 max-w-full">
                        <h3 className="text-base sm:text-lg font-bold text-slate-800 truncate overflow-hidden text-ellipsis whitespace-nowrap text-center w-full">Category Analysis</h3>
                        {activeCategory && (
                            <div className="flex items-center justify-center gap-2 text-xs min-w-0 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100 shrink-0 max-w-[120px] sm:max-w-[200px] overflow-hidden">
                                <span className="font-medium text-slate-600 truncate overflow-hidden text-ellipsis whitespace-nowrap min-w-0">
                                    {activeCategory}
                                </span>
                            </div>
                        )}
                    </div>
                    {/* Scrollable container setup to prevent jitter */}
                    <div className={`h-[200px] sm:h-[250px] w-full min-w-0 ${chartData.length > 15 ? 'overflow-x-auto custom-scroll' : 'overflow-hidden'}`}>
                        <div style={{
                            minWidth: '100%',
                            width: chartData.length > 15 ? `${Math.max(100, chartData.length * 6)}%` : '100%',
                            height: '100%'
                        }}>
                            {chartData && chartData.length > 0 ? (
                                <ResponsiveContainer width="99%" height="100%">
                                    <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                                        <XAxis dataKey="name" tick={<CustomizedXAxisTick />} interval={0} />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Bar dataKey="value" fill="#ED8936" radius={[4, 4, 0, 0]}>
                                            {chartData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <NoDataPlaceholder message="No category data" />
                            )}
                        </div>
                    </div>
                </div>

                {/* Top Leaders List */}
                <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-[32px] shadow-sm border border-slate-100/50 flex flex-col min-w-0 max-w-full h-[350px] overflow-hidden">
                    <div className="flex flex-wrap items-center justify-center gap-3 mb-4 min-w-0 max-w-full">
                        <h3 className="text-base sm:text-lg font-bold text-slate-800 truncate overflow-hidden text-ellipsis whitespace-nowrap text-center w-full">Top Categories</h3>
                        {categoricalColumns.length > 0 && (
                            <select
                                value={activeCategory}
                                onChange={(e) => setActiveCategoryState(e.target.value)}
                                className="bg-slate-50 text-xs font-bold text-indigo-600 rounded-lg px-3 py-1.5 outline-none border border-slate-200 cursor-pointer hover:border-indigo-300 focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 transition-colors max-w-[140px] sm:max-w-[200px] truncate overflow-hidden text-ellipsis shrink-0"
                                title={`Group by: ${activeCategory}`}
                            >
                                {categoricalColumns.map(c => (
                                    <option key={c} value={c} className="truncate">
                                        {`By ${c.length > 15 ? `${c.substring(0, 13)}...` : c}`}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-2 custom-scroll pr-1.5 -mr-1.5 min-h-0 py-1 min-w-0 max-w-full relative">
                        {topItems.length > 0 ? (
                            topItems.map((item, idx) => {
                                const name = typeof item.name === 'string' ? item.name : String(item.name ?? '');
                                return (
                                    <div key={`${name}-${idx}`} className="flex items-center gap-2 sm:gap-3 p-1.5 sm:p-2 hover:bg-slate-50 rounded-xl transition-colors group min-w-0 max-w-full overflow-hidden pl-3">
                                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-bold text-[0.7rem] sm:text-xs text-slate-500 bg-slate-100 group-hover:bg-white group-hover:shadow-sm shrink-0 flex-shrink-0 transition-all">
                                            #{idx + 1}
                                        </div>
                                        <div className="flex-1 min-w-0 max-w-full overflow-hidden">
                                            <div className="flex justify-between mb-1 gap-2 min-w-0 max-w-full">
                                                <span
                                                    className="text-xs sm:text-sm font-bold text-slate-700 truncate overflow-hidden text-ellipsis whitespace-nowrap min-w-0 flex-1"
                                                    title={name}
                                                >
                                                    {name}
                                                </span>
                                                <span className="text-xs sm:text-sm font-semibold text-slate-900 shrink-0 flex-shrink-0 ml-2 whitespace-nowrap">
                                                    {formatNumber(item.value)}
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden max-w-full">
                                                <div
                                                    className="h-full rounded-full transition-all duration-1000 ease-out"
                                                    style={{
                                                        width: `${topItems[0]?.value ? (item.value / topItems[0].value) * 100 : 0}%`,
                                                        backgroundColor: COLORS[idx % COLORS.length],
                                                        minWidth: '4px',
                                                        maxWidth: '100%'
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <NoDataPlaceholder message="No breakdown available" />
                        )}
                    </div>
                </div>
            </div>

        </div>
    );
};

export default ChartsDashboard;
