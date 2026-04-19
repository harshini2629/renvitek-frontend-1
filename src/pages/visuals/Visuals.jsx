import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import API from '../../api/axios';
import {
    AreaChart, Area,
    ComposedChart, Bar, Line,
    XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Legend
} from 'recharts';
import './Visuals.css';

// ─── Safe digester parser (handles JSON string or array) ─────────────────────
const parseDigesters = (entry) => {
    if (!entry) return [];
    const raw = entry.digesters;
    if (!raw) return [];
    if (typeof raw === 'string') {
        try { return JSON.parse(raw); } catch { return []; }
    }
    return Array.isArray(raw) ? raw : [];
};

// ─── Build full-month scaffold (all 1..N days) ───────────────────────────────
const getAllDaysInMonth = (yearMonth) => {
    const [year, month] = yearMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
        const day = String(i + 1).padStart(2, '0');
        return { dayNum: i + 1, dateStr: `${yearMonth}-${day}` };
    });
};

// ─── Merge backend entries into a full-month skeleton ────────────────────────
const buildFullMonthData = (yearMonth, rawData, mapFn) => {
    const allDays = getAllDaysInMonth(yearMonth);
    // Index data by date for O(1) lookup
    const dataMap = {};
    (rawData || []).forEach(d => { dataMap[d.entry_date] = d; });

    return allDays.map(({ dayNum, dateStr }) => ({
        name: String(dayNum),
        ...mapFn(dataMap[dateStr] || null)
    }));
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Visuals() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState(
        user?.access?.rrr ? 'rrr' : 'cbg'
    );
    const [monthFilter, setMonthFilter] = useState(
        new Date().toISOString().slice(0, 7)
    );

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [dailyTrends, setDailyTrends] = useState([]);
    const [monthlyStats, setMonthlyStats] = useState([]);

    const plantId = user?.plant?.id;

    // Sync tab when permissions change
    useEffect(() => {
        if (!user?.access) return;
        if (activeTab === 'rrr' && !user.access.rrr) setActiveTab('cbg');
        if (activeTab === 'cbg' && !user.access.cbg) setActiveTab('rrr');
    }, [user, activeTab]);

    // ─── Main fetch ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!plantId) return;

        const fetchData = async () => {
            setLoading(true);
            setError('');
            setDailyTrends([]);
            setMonthlyStats([]);

            try {
                // Fetch ALL records for this module once, filter client-side
                let allRecords = [];
                const endpoint =
                    activeTab === 'rrr'        ? '/api/rrr' :
                    activeTab === 'cbg_critical' ? '/api/cbg-critical' :
                                                   '/api/cbg';

                const res = await API.get(endpoint);
                const raw = Array.isArray(res.data)
                    ? res.data
                    : (res.data?.data || []);

                // Filter to this plant only
                allRecords = raw.filter(e => String(e.plant_id) === String(plantId));

                const currentYear = monthFilter.split('-')[0];

                // ── DAILY CHART: selected month only ─────────────────────────
                const monthData = allRecords.filter(e =>
                    e.entry_date.startsWith(monthFilter)
                );

                let dailyData = [];
                let dailyMeta = [];
                let dailyTitle = '';

                if (activeTab === 'rrr') {
                    dailyTitle = 'Daily Trend — FOS:TAC Ratio, pH & Feedstock';
                    dailyData = buildFullMonthData(monthFilter, monthData, (d) => {
                        if (!d) return { 'FOS:TAC Ratio': 0, 'pH Level': 0, 'Feedstock (Tons)': 0 };
                        const v1 = Number(d.titration_i_v1 || 0);
                        const v2 = Number(d.titration_i_v2 || 0);
                        const tac = v1 * 250;
                        const fos = ((v2 - v1) * 1.66 - 0.15) * 500;
                        return {
                            'FOS:TAC Ratio': tac > 0 ? parseFloat((fos / tac).toFixed(2)) : 0,
                            'pH Level':       parseFloat(d.ph_of_ds || 0),
                            'Feedstock (Tons)': parseFloat((Number(d.fs_added_to_ptt_kg_d || 0) / 1000).toFixed(3)),
                        };
                    });
                    dailyMeta = [
                        { label: 'FOS:TAC Ratio',    yAxisId: 'left',  color: '#f59e0b' },
                        { label: 'pH Level',          yAxisId: 'left',  color: '#3b82f6' },
                        { label: 'Feedstock (Tons)',  yAxisId: 'right', color: '#10b981' },
                    ];

                } else if (activeTab === 'cbg') {
                    dailyTitle = 'Daily Trend — Feedstock vs CBG Production vs Power';
                    dailyData = buildFullMonthData(monthFilter, monthData, (d) => {
                        if (!d) return { 'Feedstock (Tons)': 0, 'Power (KWh)': 0, 'CBG Produced (Tons)': 0 };
                        const digesters = parseDigesters(d);
                        const fsKg = digesters.reduce((s, dig) => s + Number(dig.fs_added_to_ptt || 0), 0);
                        return {
                            'Feedstock (Tons)':   parseFloat((fsKg / 1000).toFixed(3)),
                            'Power (KWh)':         parseFloat(d.eb_reading || 0),
                            'CBG Produced (Tons)': parseFloat((Number(d.cbg_production || 0) / 1000).toFixed(4)),
                        };
                    });
                    dailyMeta = [
                        { label: 'Feedstock (Tons)',   yAxisId: 'left',  color: '#f59e0b' },
                        { label: 'Power (KWh)',         yAxisId: 'left',  color: '#94a3b8' },
                        { label: 'CBG Produced (Tons)', yAxisId: 'right', color: '#10b981' },
                    ];

                } else {
                    // cbg_critical — daily only
                    dailyTitle = 'Daily Trend — CBG-Critical Production';
                    dailyData = buildFullMonthData(monthFilter, monthData, (d) => {
                        if (!d) return { 'Feedstock (Tons)': 0, 'CBG Produced (Tons)': 0 };
                        const digesters = parseDigesters(d);
                        const fsKg = digesters.reduce((s, dig) => s + Number(dig.fs_added_to_ptt || 0), 0);
                        return {
                            'Feedstock (Tons)':   parseFloat((fsKg / 1000).toFixed(3)),
                            'CBG Produced (Tons)': parseFloat((Number(d.cbg_production || 0) / 1000).toFixed(4)),
                        };
                    });
                    dailyMeta = [
                        { label: 'Feedstock (Tons)',   yAxisId: 'left',  color: '#f59e0b' },
                        { label: 'CBG Produced (Tons)', yAxisId: 'right', color: '#10b981' },
                    ];
                }

                if (monthData.length > 0) {
                    setDailyTrends([{ title: dailyTitle, data: dailyData, datasetsMeta: dailyMeta }]);
                }

                // ── MONTHLY COMPARISON: all months this year (skip cbg_critical) ──
                if (activeTab !== 'cbg_critical') {
                    const yearRecords = allRecords.filter(e =>
                        e.entry_date.startsWith(currentYear)
                    );

                    const annualData = MONTH_NAMES.map((monthName, mIdx) => {
                        const m = String(mIdx + 1).padStart(2, '0');
                        const prefix = `${currentYear}-${m}`;
                        const mEntries = yearRecords.filter(e => e.entry_date.startsWith(prefix));

                        const point = { name: monthName };

                        if (mEntries.length === 0) {
                            if (activeTab === 'rrr') {
                                point['Feedstock (Tons)'] = 0;
                                point['Avg Biogas (m³)'] = 0;
                            } else {
                                point['CBG Produced (Tons)'] = 0;
                                point['FS Added (Tons)'] = 0;
                            }
                            return point;
                        }

                        if (activeTab === 'rrr') {
                            const totalFS  = mEntries.reduce((acc, d) => acc + (Number(d.fs_added_to_ptt_kg_d) || 0), 0);
                            const totalGas = mEntries.reduce((acc, d) => acc + (Number(d.net_gas_produced_m3_d) || 0), 0);
                            point['Feedstock (Tons)'] = parseFloat((totalFS / 1000).toFixed(2));
                            point['Avg Biogas (m³)']  = Math.round(totalGas / mEntries.length);
                        } else {
                            const totalFS  = mEntries.reduce((acc, d) => {
                                const digs = parseDigesters(d);
                                return acc + digs.reduce((s, dig) => s + Number(dig.fs_added_to_ptt || 0), 0);
                            }, 0);
                            const totalCBG = mEntries.reduce((acc, d) => acc + (Number(d.cbg_production) || 0), 0);
                            point['CBG Produced (Tons)'] = parseFloat((totalCBG / 1000).toFixed(3));
                            point['FS Added (Tons)']     = parseFloat((totalFS / 1000).toFixed(2));
                        }
                        return point;
                    });

                    const hasStats = annualData.some(pt => Object.keys(pt).length > 1);
                    if (hasStats) {
                        const monthlyMeta = activeTab === 'rrr'
                            ? [
                                { label: 'Feedstock (Tons)', type: 'bar',  color: '#60a5fa' },
                                { label: 'Avg Biogas (m³)',  type: 'bar',  color: '#34d399' },
                              ]
                            : [
                                { label: 'FS Added (Tons)',      type: 'bar',  color: '#60a5fa' },
                                { label: 'CBG Produced (Tons)',   type: 'line', color: '#f59e0b' },
                              ];

                        setMonthlyStats([{
                            title: `Monthly Plant Performance Comparison (${currentYear})`,
                            data: annualData,
                            datasetsMeta: monthlyMeta,
                        }]);
                    }
                }

                if (allRecords.length === 0) {
                    setError('No data found for this plant.');
                } else if (monthData.length === 0) {
                    setError(`No entries found for ${monthFilter}. Showing monthly comparison only.`);
                }

            } catch (err) {
                console.error('[Visuals] Fetch error:', err);
                setError('Could not load chart data. Check your connection.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [plantId, activeTab, monthFilter]);

    // ─── Colour palette ──────────────────────────────────────────────────────
    const getColor = (index) => {
        const palette = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#94a3b8'];
        return palette[index % palette.length];
    };

    // ─── Chart renderer ──────────────────────────────────────────────────────
    const renderCharts = () => {
        const allCharts = [...dailyTrends, ...monthlyStats];
        if (allCharts.length === 0) return null;

        return (
            <div className="visuals__charts-grid">
                {allCharts.map((chart, idx) => {
                    const isMonthly    = monthlyStats.includes(chart);
                    const hasRightAxis = chart.datasetsMeta.some(ds => ds.yAxisId === 'right');

                    return (
                        <div key={idx} className="visuals__chart-card fade-in">
                            <h3 className="visuals__chart-card-title">{chart.title}</h3>
                            <div className="visuals__chart-container">
                                <ResponsiveContainer width="100%" height={360} minWidth={0} debounce={100}>
                                    {isMonthly ? (
                                        <ComposedChart data={chart.data} margin={{ top: 20, right: 50, left: 0, bottom: 20 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false}
                                                tick={{ fill: '#6b7280', fontSize: 11 }} dy={10} />
                                            <YAxis yAxisId="left" axisLine={false} tickLine={false}
                                                tick={{ fill: '#6b7280', fontSize: 11 }} dx={-5} />
                                            <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false}
                                                tick={{ fill: '#6b7280', fontSize: 11 }} dx={5} />
                                            <Tooltip
                                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontWeight: 600, padding: '12px' }}
                                                itemStyle={{ padding: '3px 0' }}
                                            />
                                            <Legend iconType="circle" wrapperStyle={{ paddingTop: '16px' }} />
                                            {chart.datasetsMeta.map((ds, dIndex) =>
                                                ds.type === 'bar' ? (
                                                    <Bar key={ds.label} dataKey={ds.label} yAxisId="left"
                                                        fill={ds.color || getColor(dIndex)} radius={[4, 4, 0, 0]} />
                                                ) : (
                                                    <Line key={ds.label} type="monotone" dataKey={ds.label} yAxisId="right"
                                                        stroke={ds.color || getColor(dIndex)} strokeWidth={3}
                                                        dot={{ r: 4, fill: ds.color || getColor(dIndex) }} activeDot={{ r: 6 }} />
                                                )
                                            )}
                                        </ComposedChart>
                                    ) : (
                                        <AreaChart data={chart.data} margin={{ top: 20, right: 50, left: 0, bottom: 20 }}>
                                            <defs>
                                                {chart.datasetsMeta.map((ds, dIndex) => (
                                                    <linearGradient key={`grad-${idx}-${dIndex}`} id={`grad-${idx}-${dIndex}`} x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%"  stopColor={ds.color || getColor(dIndex)} stopOpacity={0.25} />
                                                        <stop offset="95%" stopColor={ds.color || getColor(dIndex)} stopOpacity={0}    />
                                                    </linearGradient>
                                                ))}
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false}
                                                tick={{ fill: '#6b7280', fontSize: 11 }} dy={10} interval={0} />
                                            <YAxis yAxisId="left" axisLine={false} tickLine={false}
                                                tick={{ fill: '#6b7280', fontSize: 11 }} dx={-5} />
                                            {hasRightAxis && (
                                                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false}
                                                    tick={{ fill: '#6b7280', fontSize: 11 }} dx={5} />
                                            )}
                                            <Tooltip
                                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontWeight: 600, padding: '12px' }}
                                                itemStyle={{ padding: '3px 0' }}
                                            />
                                            <Legend iconType="circle" wrapperStyle={{ paddingTop: '16px' }} />
                                            {chart.datasetsMeta.map((ds, dIndex) => (
                                                <Area key={ds.label} type="monotone" dataKey={ds.label}
                                                    yAxisId={ds.yAxisId || 'left'}
                                                    stroke={ds.color || getColor(dIndex)}
                                                    strokeWidth={3}
                                                    fillOpacity={1}
                                                    fill={`url(#grad-${idx}-${dIndex})`}
                                                    activeDot={{ r: 5, strokeWidth: 0 }}
                                                />
                                            ))}
                                        </AreaChart>
                                    )}
                                </ResponsiveContainer>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    // ─── UI ──────────────────────────────────────────────────────────────────
    return (
        <div className="visuals">
            <div className="visuals__header">
                <div>
                    <h1 className="visuals__title">Professional Visuals</h1>
                    <p className="visuals__desc">Dynamic, high-resolution trends extracted from your data.</p>
                </div>
                <div className="visuals__controls">
                    <DatePicker
                        selected={new Date(monthFilter + '-01')}
                        onChange={(date) => {
                            if (date) {
                                const y = date.getFullYear();
                                const m = String(date.getMonth() + 1).padStart(2, '0');
                                setMonthFilter(`${y}-${m}`);
                            }
                        }}
                        dateFormat="MMMM yyyy"
                        showMonthYearPicker
                        className="input visuals__month-picker"
                        id="visuals-month"
                        popperPlacement="bottom-end"
                        portalId="root"
                    />
                </div>
            </div>

            <div className="visuals__tabs">
                {user?.access?.rrr && (
                    <button className={`visuals__tab ${activeTab === 'rrr' ? 'visuals__tab--active' : ''}`}
                        onClick={() => setActiveTab('rrr')}>
                        RRR Reports
                    </button>
                )}
                {user?.access?.cbg && (
                    <button className={`visuals__tab ${activeTab === 'cbg' ? 'visuals__tab--active' : ''}`}
                        onClick={() => setActiveTab('cbg')}>
                        CBG Reports
                    </button>
                )}
                {user?.access?.cbg_critical && (
                    <button className={`visuals__tab ${activeTab === 'cbg_critical' ? 'visuals__tab--active' : ''}`}
                        onClick={() => setActiveTab('cbg_critical')}>
                        CBG-Critical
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

                {!loading && error && (
                    <div className="visuals__alert">{error}</div>
                )}

                {!loading && (dailyTrends.length > 0 || monthlyStats.length > 0) && renderCharts()}
            </div>
        </div>
    );
}
