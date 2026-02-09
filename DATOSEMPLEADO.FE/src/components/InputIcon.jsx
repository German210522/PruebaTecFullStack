import React from 'react';

export const InputIcon = ({ label, name, type = "text", value, onChange, placeholder, icon, darkMode, required = false }) => (
  <div className="space-y-1.5">
    <label className={`text-xs font-bold uppercase tracking-wide ml-1 ${darkMode ? 'text-slate-300' : 'text-slate-500'}`}>
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
    <div className="relative group">
      <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${darkMode ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-400 group-focus-within:text-indigo-500'}`}>
        {icon}
      </div>
      <input name={name} type={type} value={value} onChange={onChange} placeholder={placeholder} required={required}
        className={`w-full pl-10 pr-4 py-3.5 rounded-xl border-2 outline-none font-medium transition-all backdrop-blur-sm
          ${darkMode ? 'bg-slate-900/50 border-slate-700 focus:border-indigo-500 text-white placeholder-slate-500' : 'bg-white/80 border-slate-100 focus:bg-white focus:border-indigo-500 focus:shadow-lg focus:shadow-indigo-100 text-slate-800'}`} 
      />
    </div>
  </div>
);