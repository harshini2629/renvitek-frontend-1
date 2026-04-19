import React from 'react';

const Card = ({ children, className = '', title, action, noPadding = false, ...props }) => {
  return (
    <div 
      className={`bg-[var(--glass-bg)] backdrop-blur-md rounded-2xl border border-[var(--glass-border)] shadow-[var(--glass-shadow)] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl ${className}`}
      {...props}
    >
      {(title || action) && (
        <div className="px-6 py-4 border-b border-[var(--border-color)] flex justify-between items-center bg-[rgba(255,255,255,0.02)]">
          {title && <h3 className="text-base font-bold text-[var(--green-darkest)] m-0 flex items-center gap-2 tracking-tight">
            <div className="w-1.5 h-4 bg-[var(--green-primary)] rounded-full"></div>
            {title}
          </h3>}
          {action && <div>{action}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-6'}>
        {children}
      </div>
    </div>
  );
};

export default Card;
