import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './HistoryHub.css';

/* ─── Icons ─────────────────────────────────────────────────────────── */
const FeedIcon = () => (
    <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h10M4 18h6" />
    </svg>
);

const DocIcon = () => (
    <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
);

const BarIcon = () => (
    <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m0 0a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v14" />
    </svg>
);

const WarnIcon = () => (
    <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
);

const ArrowIcon = () => (
    <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
    </svg>
);

export default function HistoryHub() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const modules = [
        {
            key: 'feed',
            always: true,
            title: 'Feed Preparation',
            desc: 'View all past feedstock preparation entries, total solids, and water additions.',
            path: '/feed-prep/history',
            icon: <FeedIcon />,
            accent: 'feed',
            tag: 'Feedstock',
        },
        {
            key: 'rrr',
            always: false,
            access: user?.access?.rrr,
            title: 'RRR',
            desc: 'Browse daily digester readings, FOS/TAC ratios, pH levels, and recovery data.',
            path: '/module/rrr/history',
            icon: <DocIcon />,
            accent: 'rrr',
            tag: 'Digester',
        },
        {
            key: 'cbg',
            always: false,
            access: user?.access?.cbg,
            title: 'CBG',
            desc: 'Explore compressed biogas production, composition, and power consumption records.',
            path: '/module/cbg/history',
            icon: <BarIcon />,
            accent: 'cbg',
            tag: 'Biogas',
        },
        {
            key: 'cbg_critical',
            always: false,
            access: user?.access?.cbg_critical,
            title: 'CBG-Critical',
            desc: 'Trace critical monitoring data — ORP, temperature, and titration results.',
            path: '/module/cbg-critical/history',
            icon: <WarnIcon />,
            accent: 'critical',
            tag: 'Critical',
        },
    ].filter(m => m.always || m.access);

    return (
        <div className="hub">
            {/* Header */}
            <div className="hub__header">
                <div className="hub__header-text">
                    <h1 className="hub__title">History</h1>
                    <p className="hub__subtitle">Access historical records for all your active modules.</p>
                </div>
                <div className="hub__badge">{modules.length} module{modules.length !== 1 ? 's' : ''} available</div>
            </div>

            {/* Cards */}
            <div className="hub__grid">
                {modules.map(mod => (
                    <div
                        key={mod.key}
                        className={`hub__card hub__card--${mod.accent}`}
                        onClick={() => navigate(mod.path)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={e => e.key === 'Enter' && navigate(mod.path)}
                    >
                        {/* Top accent bar */}
                        <div className="hub__card-bar" />

                        {/* Icon + Tag row */}
                        <div className="hub__card-top">
                            <div className={`hub__card-icon hub__card-icon--${mod.accent}`}>
                                {mod.icon}
                            </div>
                            <span className={`hub__card-tag hub__card-tag--${mod.accent}`}>{mod.tag}</span>
                        </div>

                        {/* Body */}
                        <div className="hub__card-body">
                            <h2 className="hub__card-title">{mod.title}</h2>
                            <p className="hub__card-desc">{mod.desc}</p>
                        </div>

                        {/* Button */}
                        <button
                            className="hub__card-btn"
                            onClick={e => { e.stopPropagation(); navigate(mod.path); }}
                        >
                            View History <ArrowIcon />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
