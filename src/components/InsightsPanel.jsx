import React from 'react';
import { TrendingUp, Award, Target, Zap, ArrowUpRight, ArrowDownRight, Layers } from 'lucide-react';

const InsightsPanel = ({ processedData }) => {
    const { stats, aggregations, categoricalColumns, mainMetric } = processedData;
    const colStats = stats[mainMetric];
    const mainCat = categoricalColumns[0];
    const catAgg = aggregations[mainCat] ? aggregations[mainCat][mainMetric] : [];

    const insights = [];

    // Helper to formatting labels smartly
    const formatLabel = (prefix, metric) => {
        const lowerMetric = metric.toLowerCase();
        const lowerPrefix = prefix.toLowerCase();
        if (lowerMetric.includes(lowerPrefix)) return metric; // e.g. "Total Value" -> "Total Value", not "Total Total Value"
        return `${prefix} ${metric}`;
    };

    if (colStats) {
        // 1. Total
        insights.push({
            label: formatLabel('Total', mainMetric),
            value: colStats.sum.toLocaleString(undefined, { maximumFractionDigits: 0 }),
            subtext: 'Cumulative Volume',
            icon: <Layers className="w-5 h-5 text-[#4C51BF]" />,
            bg: 'bg-[#EEF2FF]',
            trend: colStats.pctChange,
        });

        // 2. Average
        insights.push({
            label: 'Avg. per Entry',
            value: colStats.avg.toLocaleString(undefined, { maximumFractionDigits: 1 }),
            subtext: `Based on ${colStats.count ? colStats.count.toLocaleString() : 'all'} records`,
            icon: <Target className="w-5 h-5 text-orange-500" />,
            bg: 'bg-orange-50',
            trend: null
        });

        // 3. Peak
        insights.push({
            label: 'All-Time Peak',
            value: colStats.max.toLocaleString(),
            subtext: 'Highest single record',
            icon: <TrendingUp className="w-5 h-5 text-emerald-500" />,
            bg: 'bg-emerald-50',
            trend: null
        });
    }

    // 4. Category
    if (catAgg.length > 0) {
        const top = catAgg.sort((a, b) => b.value - a.value)[0];
        insights.push({
            label: 'Top Performer',
            value: top.name,
            subtext: `${top.value.toLocaleString()} in ${mainCat}`,
            icon: <Zap className="w-5 h-5 text-purple-500" />,
            bg: 'bg-purple-50',
            trend: null
        });
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
            {insights.map((item, idx) => (
                <div
                    key={idx}
                    className="bg-white p-4 lg:p-6 rounded-[24px] shadow-sm border border-slate-100 flex flex-col justify-between min-h-[140px] h-auto w-full min-w-0 max-w-full overflow-hidden"
                >
                    <div className="flex flex-col items-center gap-3 lg:gap-4 mb-2 min-w-0">
                        <div className={`w-10 h-10 lg:w-12 lg:h-12 rounded-2xl flex items-center justify-center shrink-0 flex-shrink-0 ${item.bg}`}>
                            {item.icon}
                        </div>
                        <div className="flex flex-col gap-1 min-w-0 w-full overflow-hidden text-center">
                            <span
                                className="text-slate-500 text-xs font-bold uppercase tracking-wider line-clamp-2 break-words overflow-hidden text-ellipsis w-full text-center"
                                title={item.label}
                            >
                                {item.label}
                            </span>
                            <span
                                className="text-2xl lg:text-3xl font-extrabold text-slate-800 tracking-tight mt-0.5 truncate w-full leading-tight overflow-hidden text-ellipsis whitespace-nowrap text-center"
                                title={item.value}
                            >
                                {item.value}
                            </span>
                        </div>
                    </div>

                    {/* Footer Area with auto-top margin to push to bottom if height allows, but flexible if content is large */}
                    <div className="flex items-center justify-center gap-2 mt-auto pt-2 min-w-0 max-w-full overflow-hidden flex-wrap">
                        {item.trend !== null && item.trend !== undefined ? (
                            <div className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-full shrink-0 flex-shrink-0 whitespace-nowrap ${item.trend >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                {item.trend >= 0 ? '+' : ''}{item.trend.toFixed(1)}%
                                {item.trend >= 0 ? <ArrowUpRight className="w-3 h-3 ml-1 shrink-0" /> : <ArrowDownRight className="w-3 h-3 ml-1 shrink-0" />}
                            </div>
                        ) : null}
                        <span className="text-slate-400 text-xs font-medium truncate overflow-hidden text-ellipsis whitespace-nowrap text-center" title={item.subtext}>{item.subtext}</span>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default InsightsPanel;
