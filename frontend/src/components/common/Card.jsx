import React from 'react';

const Card = ({ children, className = '', hover = false, ...props }) => {
  return (
    <div
      className={`bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-md p-5 ${
        hover ? 'hover:border-slate-300 dark:hover:border-slate-600 transition-colors' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
