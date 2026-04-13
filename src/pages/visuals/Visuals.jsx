import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { getMonthlyRRRReport, getMonthlyCBGReport, getMonthlyRRRReportData, getMonthlyCBGReportData, getMonthlyCBGCriticalReportData } from '../../services/reportService';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import './Visuals.css';

export default function Visuals() {
    const { user } = useAuth();

    const [activeTab, setActiveTab] = useState(user?.access?.rrr ? 'rrr' : 'cbg');
    const [monthFilter, setMonthFilter] = useState(new Date().toISOString().slice(0, 7));

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [rawHtml, setRawHtml] = useState(null);
    const [dailyTrends, setDailyTrends] = useState([]);
    const [monthlyStats, setMonthlyStats] = useState([]);
    const trendsExtracted = useRef(false);

    const iframeRef = useRef(null);
    const plantId = user?.plant?.id;

    // If user permissions change after load
    useEffect(() => {
        if (!user?.access) return;
        if (activeTab === 'rrr' && !user.access.rrr) setActiveTab('cbg');
        if (activeTab === 'cbg' && !user.access.cbg) setActiveTab('rrr');
    }, [user, activeTab]);

    useEffect(() => {
        const fetchReportData = async () => {
            if (!plantId) return;
            setLoading(true);
            setError('');
            setRawHtml(null);
            setDailyTrends([]);
            setMonthlyStats([]);
            trendsExtracted.current = false;

            try {
                // 1. Fetch the CURRENT SELECTED MONTH (for Daily Trends)
                let rawData;
                if (activeTab === 'rrr') {
                    rawData = await getMonthlyRRRReportData(plantId, monthFilter);
                } else if (activeTab === 'cbg_critical') {
                    rawData = await getMonthlyCBGCriticalReportData(plantId, monthFilter);
                } else {
                    rawData = await getMonthlyCBGReportData(plantId, monthFilter);
                }

                if (rawData && rawData.length > 0) {
                    const sorted = rawData.sort((a, b) => a.entry_date.localeCompare(b.entry_date));
                    
                    const dailyData = sorted.map(d => {
                        const dateLabel = new Date(d.entry_date + "T00:00:00").toLocaleDateString("en-GB", { day: '2-digit', month: 'short' });
                        const point = { name: dateLabel };
                        
                        if (activeTab === 'rrr') {
                            const tac = Number(d.titration_i_v1 || 0) * 250;
                            const fos = ((Number(d.titration_i_v2 || 0) - Number(d.titration_i_v1 || 0)) * 1.66 - 0.15) * 500;
                            point['FOS:TAC Ratio'] = tac > 0 ? parseFloat((fos / tac).toFixed(2)) : 0;
                            point['pH Level'] = parseFloat(d.ph_of_ds || 0);
                            point['Feedstock (Kgs)'] = parseFloat(d.fs_added_to_ptt_kg_d || 0);
                        } else {
                            const fs = d.digesters?.reduce((s, dig) => s + Number(dig.fs_added_to_ptt || 0), 0) || 0;
                            const gas = d.digesters?.reduce((s, dig) => s + Number(dig.net_gas_produced || 0), 0) || 0;
                            point['Feedstock (Kgs)'] = fs;
                            point['Biogas Produced (scm)'] = gas;
                            point['CBG Produced (Kgs)'] = parseFloat(d.cbg_production || 0);
                        }
                        return point;
                    });

                    setDailyTrends([{
                        title: activeTab === 'rrr' ? 'FOS:TAC Ratio, pH & Feedstock Trends' : 'Daily Production & Feedstock Trends',
                        datasetsMeta: activeTab === 'rrr' 
                            ? [{ label: 'FOS:TAC Ratio', type: 'line' }, { label: 'pH Level', type: 'line' }, { label: 'Feedstock (Kgs)', type: 'line', yAxisId: 'right' }]
                            : [{ label: 'Feedstock (Kgs)', type: 'line' }, { label: 'Biogas Produced (scm)', type: 'line' }, { label: 'CBG Produced (Kgs)', type: 'line' }],
                        data: dailyData
                    }]);
                    trendsExtracted.current = true;
                } else {
                    setDailyTrends([]);
                }

                // 2. Fetch ALL MONTHS of the current year (for Statistical Averages)
                const currentYear = monthFilter.split('-')[0];
                const months = Array.from({ length: 12 }, (_, i) => `${currentYear}-${String(i + 1).padStart(2, '0')}`);
                
                const yearlyResults = await Promise.all(
                  months.map(m => {
                      if (activeTab === 'rrr') return getMonthlyRRRReportData(plantId, m);
                      if (activeTab === 'cbg_critical') return getMonthlyCBGCriticalReportData(plantId, m);
                      return getMonthlyCBGReportData(plantId, m);
                  })
                );

                const annualAverages = yearlyResults.map((resData, mIdx) => {
                    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
                    const point = { name: monthNames[mIdx] };
                    
                    if (!resData || resData.length === 0) return point;
                    
                    if (activeTab === 'rrr') {
                        const totalFeedstock = resData.reduce((acc, d) => acc + (Number(d.fs_added_to_ptt_kg_d) || 0), 0);
                        const totalGas = resData.reduce((acc, d) => acc + (Number(d.net_gas_produced_m3_d) || 0), 0);
                        point['Avg Feedstock (Kgs)'] = Math.round(totalFeedstock / resData.length);
                        point['Avg Biogas (m³)'] = Math.round(totalGas / resData.length);
                    } else {
                        const totalFeedstock = resData.reduce((acc, d) => acc + (d.digesters?.reduce((s, dig) => s + Number(dig.fs_added_to_ptt || 0), 0) || 0), 0);
                        const totalCBG = resData.reduce((acc, d) => acc + (Number(d.cbg_production) || 0), 0);
                        point['Avg Feedstock (Kgs)'] = Math.round(totalFeedstock / resData.length);
                        point['Avg CBG Production (Kgs)'] = Math.round(totalCBG / resData.length);
                    }

                    return point;
                });

                const hasStats = annualAverages.some(pt => Object.keys(pt).length > 1);

                if (hasStats) {
                    setMonthlyStats([{
                        title: `Statistical Averages (${currentYear})`,
                        datasetsMeta: activeTab === 'rrr' 
                          ? [{ label: 'Avg Feedstock (Kgs)', type: 'bar' }, { label: 'Avg Biogas (m³)', type: 'bar' }]
                          : [{ label: 'Avg Feedstock (Kgs)', type: 'bar' }, { label: 'Avg CBG Production (Kgs)', type: 'bar' }],
                        data: annualAverages
                    }]);
                } else {
                    setMonthlyStats([]);
                }
                
                if (rawData?.length === 0 && !hasStats) {
                    setError('No data found for this period.');
                }

            } catch (err) {
                console.error("Error fetching visuals data:", err);
                setError('Could not fully populate analytical charts. Check connectivity.');
            } finally {
                setLoading(false);
            }
        };

        fetchReportData();
    }, [plantId, activeTab, monthFilter]);

    const handleIframeLoad = () => {
        // Legacy scavenger logic removed
    };

    const getGradientColors = (index) => {
        const palette = [
            ['#f59e0b', '#fbbf24'],
            ['#34d399', '#10b981'],
            ['#3b82f6', '#60a5fa'],
            ['#8b5cf6', '#a78bfa']
        ];
        return palette[index % palette.length];
    };

    const renderAnimatedCharts = () => {
        const allCharts = [...dailyTrends, ...monthlyStats];
        if (allCharts.length === 0) return null;

        return (
            <div className="visuals__charts-grid">
                {allCharts.map((chart, idx) => (
                    <div key={idx} className="visuals__chart-card fade-in">
                        <h3 className="visuals__chart-card-title">{chart.title}</h3>
                        <div className="visuals__chart-container">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chart.data} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                                    <defs>
                                        {chart.datasetsMeta.map((ds, dIndex) => {
                                            const colors = getGradientColors(dIndex);
                                            return (
                                                <linearGradient key={`color-${dIndex}`} id={`color-${idx}-${dIndex}`} x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={colors[0]} stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor={colors[0]} stopOpacity={0} />
                                                </linearGradient>
                                            );
                                        })}
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dy={15} />
                                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dx={-10} />
                                    {chart.datasetsMeta.some(ds => ds.yAxisId === 'right') && (
                                        <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dx={10} />
                                    )}
                                    <Tooltip
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)', fontWeight: '600', padding: '12px' }}
                                        itemStyle={{ padding: '4px 0' }}
                                    />
                                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />

                                    {chart.datasetsMeta.map((ds, dIndex) => {
                                        const colors = getGradientColors(dIndex);
                                        return (
                                            <Area
                                                key={ds.label}
                                                type="monotone"
                                                dataKey={ds.label}
                                                yAxisId={ds.yAxisId || 'left'}
                                                stroke={colors[0]}
                                                strokeWidth={4}
                                                fillOpacity={1}
                                                fill={`url(#color-${idx}-${dIndex})`}
                                                activeDot={{ r: 6, strokeWidth: 0, fill: colors[0] }}
                                            />
                                        );
                                    })}
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="visuals">
            <div className="visuals__header">
                <div>
                    <h1 className="visuals__title">Professional Visuals</h1>
                    <p className="visuals__desc">Dynamic, high-resolution trends extracted smoothly from your data streams.</p>
                </div>
                <div className="visuals__controls">
                    <DatePicker
                        selected={new Date(monthFilter + '-01')}
                        onChange={(date) => {
                            if (date) {
                                const year = date.getFullYear();
                                const month = String(date.getMonth() + 1).padStart(2, '0');
                                setMonthFilter(`${year}-${month}`);
                            }
                        }}
                        dateFormat="MMMM yyyy"
                        showMonthYearPicker
                        className="input visuals__month-picker"
                        id="visuals-month"
                        popperPlacement="bottom-end"
                    />
                </div>
            </div>

            <div className="visuals__tabs">
                {user?.access?.rrr && (
                    <button
                        className={`visuals__tab ${activeTab === 'rrr' ? 'visuals__tab--active' : ''}`}
                        onClick={() => setActiveTab('rrr')}
                    >
                        RRR Reports
                    </button>
                )}
                {user?.access?.cbg && (
                    <button
                        className={`visuals__tab ${activeTab === 'cbg' ? 'visuals__tab--active' : ''}`}
                        onClick={() => setActiveTab('cbg')}
                    >
                        CBG Reports
                    </button>
                )}
                {user?.access?.cbg_critical && (
                    <button
                        className={`visuals__tab ${activeTab === 'cbg_critical' ? 'visuals__tab--active' : ''}`}
                        onClick={() => setActiveTab('cbg_critical')}
                    >
                        CBG-Critical Reports
                    </button>
                )}
            </div>

            <div className="visuals__content">
                {loading && (
                    <div className="visuals__loading">
                        <div className="visuals__spinner" />
                        <p>Constructing visuals...</p>
                    </div>
                )}

                {error && !loading && (
                    <div className="visuals__alert">
                        {error}
                    </div>
                )}

                {!loading && !error && rawHtml && !trendsExtracted.current && (
                    <div className="visuals__loading">
                        <div className="visuals__spinner visuals__spinner--pulse" />
                        <p>Harvesting Graph Data...</p>
                        {/* Ghost Iframe used exclusively for harvesting real Javascript context */}
                        <iframe
                            ref={iframeRef}
                            srcDoc={rawHtml}
                            style={{ width: '0', height: '0', border: 'none', position: 'absolute', opacity: 0 }}
                            onLoad={handleIframeLoad}
                            title="Graph Harvester"
                        />
                    </div>
                )}

                {!loading && (dailyTrends.length > 0 || monthlyStats.length > 0) && renderAnimatedCharts()}
            </div>
        </div>
    );
}
