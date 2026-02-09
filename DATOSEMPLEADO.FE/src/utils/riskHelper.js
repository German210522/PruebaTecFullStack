export const getRiskLevel = (age) => {
  const e = parseInt(age);
  
  if (e >= 18 && e <= 25) return { 
    container: "bg-white border-emerald-200 text-slate-600 dark:bg-slate-800 dark:border-emerald-900 dark:text-slate-300", 
    dot: "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.4)]",
    label: "FUERA DE PELIGRO", 
  };
  
  if (e >= 26 && e <= 50) return { 
    container: "bg-white border-amber-200 text-slate-600 dark:bg-slate-800 dark:border-amber-900 dark:text-slate-300", 
    dot: "bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.4)]",
    label: "PRECAUCIÓN", 
  };
  
  if (e >= 51) return { 
    container: "bg-white border-rose-200 text-slate-600 dark:bg-slate-800 dark:border-rose-900 dark:text-slate-300", 
    dot: "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.4)]",
    label: "QUÉDESE EN CASA", 
  };
  
  return { container: "bg-slate-50 border-slate-200", dot: "bg-slate-400", label: "N/A" };
};