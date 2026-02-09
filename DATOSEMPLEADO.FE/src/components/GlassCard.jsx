import React from 'react';

export const GlassCard = ({ title, value, icon, isActive, onClick, theme, subtitle, darkMode }) => {
  const activeStyle = `bg-gradient-to-br ${theme.gradient} text-white shadow-xl shadow-${theme.shadowColor}/30 scale-[1.02] ring-0 border-transparent`;
  const inactiveStyle = darkMode 
    ? "bg-slate-800/40 border border-white/10 hover:bg-slate-800/60 text-slate-200 hover:border-white/20" 
    : "bg-white/60 border border-white/50 hover:bg-white/80 text-slate-600 hover:shadow-lg hover:-translate-y-1";

  return (
    <button onClick={onClick} className={`backdrop-blur-xl w-full text-left relative overflow-hidden p-6 rounded-3xl transition-all duration-500 ease-out group ${isActive ? activeStyle : inactiveStyle}`}>
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full opacity-20 transition-transform group-hover:scale-150 ${isActive ? 'bg-white' : theme.accentBg}`}></div>
      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div className={`p-3 rounded-2xl ${isActive ? 'bg-white/20 backdrop-blur-sm text-white' : (darkMode ? 'bg-white/10 text-white' : theme.iconBg + ' ' + theme.iconColor)}`}>
            {icon}
          </div>
          {isActive && <span className="animate-pulse w-3 h-3 bg-white rounded-full"></span>}
        </div>
        <div>
          <p className={`text-xs font-bold uppercase tracking-wider mb-1 opacity-80`}>{title}</p>
          <h3 className="text-4xl font-black tracking-tight">{value}</h3>
          <p className={`text-xs font-medium mt-2 flex items-center gap-1 opacity-90`}>{isActive ? '● Filtro Activo' : subtitle}</p>
        </div>
      </div>
    </button>
  );
};