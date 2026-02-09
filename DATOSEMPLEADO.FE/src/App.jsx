import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';

// Importamos componentes
import { Icons } from './components/Icons';
import { GlassCard } from './components/GlassCard';
import { InputIcon } from './components/InputIcon';
import { getRiskLevel } from './utils/riskHelper';

// Configuración
const API_URL = 'http://127.0.0.1:3000'; // URL Base (sin /colaborador)
const ITEMS_PER_PAGE = 6;

function App() {
  // --- ESTADOS DE SESIÓN ---
  const [token, setToken] = useState(localStorage.getItem('token_colaboradores')); 
  const [userLogin, setUserLogin] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');

  // --- ESTADOS DEL DASHBOARD ---
  const [colaboradores, setColaboradores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(null);
  const [form, setForm] = useState({ nombre: '', apellido: '', direccion: '', edad: '', profesion: '', estadocivil: '' });
  const [toast, setToast] = useState({ show: false, msg: '', type: '' });
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [activeFilter, setActiveFilter] = useState('all');

  // --- EFECTOS GENERALES ---
  useEffect(() => {
    if (darkMode) { document.documentElement.classList.add('dark'); localStorage.setItem('theme', 'dark'); }
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('theme', 'light'); }
  }, [darkMode]);

  // Configurar Axios cada vez que cambie el token
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchData();
    }
  }, [token]);

  // --- LÓGICA DE LOGIN ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setLoginError('');
    try {
      const { data } = await axios.post(`${API_URL}/login`, userLogin);
      const receivedToken = data.token;
      localStorage.setItem('token_colaboradores', receivedToken);
      setToken(receivedToken);
    } catch (err) {
      console.error(err);
      setLoginError('Usuario o contraseña incorrectos');
    } finally {
      setProcessing(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token_colaboradores');
    setToken(null);
    setColaboradores([]);
    setUserLogin({ username: '', password: '' }); // Limpiamos campos de login por seguridad
  };

  // --- LÓGICA DEL DASHBOARD ---
  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/colaborador`);
      setColaboradores(data);
    } catch (err) { 
      console.error(err);
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        handleLogout(); // Si el token venció, sacamos al usuario
      }
    } finally { setLoading(false); }
  };

  const filteredData = useMemo(() => {
    let data = [...colaboradores];
    if (activeFilter === 'risk') data = data.filter(c => (c.edad || c.EDAD) >= 51);
    else if (activeFilter === 'sortAge') data = data.sort((a, b) => (b.edad || b.EDAD) - (a.edad || a.EDAD));
    else data = data.sort((a, b) => (b.idcolaborador || b.IDCOLABORADOR) - (a.idcolaborador || a.IDCOLABORADOR));
    return data.filter(c => `${c.nombre} ${c.apellido} ${c.profesion} ${c.direccion}`.toLowerCase().includes(search.toLowerCase()));
  }, [colaboradores, search, activeFilter]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredData.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredData, currentPage]);

  const stats = useMemo(() => {
    const total = colaboradores.length;
    const avgAge = total ? Math.round(colaboradores.reduce((acc, c) => acc + (c.edad || c.EDAD), 0) / total) : 0;
    const critical = colaboradores.filter(c => (c.edad || c.EDAD) > 50).length;
    return { total, avgAge, critical };
  }, [colaboradores]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);

  // --- HANDLERS Y VALIDACIONES STRICTAS ---
  const showToast = (msg, type = 'success') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast({ ...toast, show: false }), 3000);
  };

  const handleNameInput = (e, field) => { if (e.target.value === '' || /^[a-zA-ZÀ-ÿ\u00f1\u00d1\s]+$/.test(e.target.value)) setForm({ ...form, [field]: e.target.value }); };
  const handleJobInput = (e) => { if (e.target.value === '' || /^[a-zA-ZÀ-ÿ\u00f1\u00d10-9\s.\-]+$/.test(e.target.value)) setForm({ ...form, profesion: e.target.value }); };
  const handleAddressInput = (e) => { if (!/[<>{}]/.test(e.target.value)) setForm({ ...form, direccion: e.target.value }); };

  // --- FUNCIÓN DE GUARDAR BLINDADA ---
  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. HELPER: Detectar basura (letras repetidas, sin vocales)
    const esSospechoso = (texto) => {
      const tieneVocales = /[aeiouáéíóúü]/i.test(texto);
      const repeticiones = /(.)\1\1/i.test(texto); // Detecta 3 letras iguales seguidas (ej: aaa)
      return !tieneVocales || repeticiones;
    };

    // 2. HELPER: Capitalizar (juan -> Juan)
    const capitalizar = (texto) => {
      if (!texto) return '';
      return texto.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase());
    };

    // --- VALIDACIONES (SI NO SE CUMPLEN, SE DETIENE TODO) ---
    // Nombre
    if (form.nombre.trim().length < 3) { showToast("El nombre es muy corto.", "warning"); return; }
    if (esSospechoso(form.nombre)) { showToast("El nombre no parece válido.", "warning"); return; }

    // Apellido
    if (form.apellido.trim().length < 3) { showToast("El apellido es muy corto.", "warning"); return; }
    if (esSospechoso(form.apellido)) { showToast("El apellido no parece válido.", "warning"); return; }

    // Profesión
    if (form.profesion.trim().length < 4) { showToast("La profesión es muy corta.", "warning"); return; }
    if (esSospechoso(form.profesion)) { showToast("La profesión no parece válida.", "warning"); return; }

    // Dirección
    if (form.direccion.trim().length < 5) { showToast("La dirección debe ser más detallada.", "warning"); return; }

    // --- PREPARAR DATOS (Limpiar y Capitalizar) ---
    const datosLimpios = {
      ...form,
      nombre: capitalizar(form.nombre.trim()),
      apellido: capitalizar(form.apellido.trim()),
      profesion: capitalizar(form.profesion.trim()),
      direccion: form.direccion.trim()
    };
    
    setProcessing(true);
    try {
      if (isEditing) {
        await axios.put(`${API_URL}/colaborador/${isEditing}`, datosLimpios);
        showToast("Registro actualizado correctamente");
      } else {
        await axios.post(`${API_URL}/colaborador`, datosLimpios);
        showToast("Registro creado correctamente");
      }
      setIsModalOpen(false);
      setTimeout(() => fetchData(), 100);
      setCurrentPage(1);
    } catch (err) {
      console.error(err);
      showToast("Error en operación", "error");
    } finally { setProcessing(false); }
  };

  const handleDelete = async (id) => {
    if (confirm('¿Eliminar registro permanentemente?')) {
      try {
        await axios.delete(`${API_URL}/colaborador/${id}`);
        showToast("Registro eliminado");
        fetchData();
      } catch (err) { console.error(err); }
    }
  };

  const handleRiskAnalysis = (edad) => {
    const risk = getRiskLevel(edad);
    showToast(`${risk.label}`, risk.label.includes("FUERA") ? 'success' : risk.label.includes("PRECAUCIÓN") ? 'warning' : 'error');
  };

  const openModal = (colab = null) => {
    if (colab) {
      setIsEditing(colab.idcolaborador || colab.IDCOLABORADOR);
      setForm({
        nombre: colab.nombre || colab.NOMBRE,
        apellido: colab.apellido || colab.APELLIDO,
        direccion: colab.direccion || colab.DIRECCION,
        edad: colab.edad || colab.EDAD,
        profesion: colab.profesion || colab.PROFESION,
        estadocivil: colab.estadocivil || colab.ESTADOCIVIL
      });
    } else { setIsEditing(null); setForm({ nombre: '', apellido: '', direccion: '', edad: '', profesion: '', estadocivil: '' }); }
    setIsModalOpen(true);
  };

  // --- VISTA DE LOGIN (LIMPIA Y SEGURA) ---
  if (!token) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-500 ${darkMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
        <div className="absolute top-4 right-4">
            <button onClick={() => setDarkMode(!darkMode)} className={`p-3 rounded-xl ${darkMode ? 'bg-slate-800 text-yellow-400' : 'bg-white text-slate-500 shadow-sm'}`}>{darkMode ? <Icons.Sun /> : <Icons.Moon />}</button>
        </div>
        <div className={`w-full max-w-md p-8 rounded-3xl shadow-2xl border backdrop-blur-xl ${darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-white/70 border-white'}`}>
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-black text-3xl shadow-lg shadow-indigo-500/30 mb-4">G</div>
            <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>Bienvenido</h1>
            <p className={`text-sm mt-2 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Acceso Seguro al Dashboard</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-1.5">
                <label className={`text-xs font-bold uppercase ml-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Usuario</label>
                <input type="text" value={userLogin.username} onChange={e => setUserLogin({...userLogin, username: e.target.value})} className={`w-full px-4 py-3.5 rounded-xl border outline-none font-medium ${darkMode ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-white border-slate-200'}`} placeholder="Ingrese su usuario" />
            </div>
            <div className="space-y-1.5">
                <label className={`text-xs font-bold uppercase ml-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Contraseña</label>
                <input type="password" value={userLogin.password} onChange={e => setUserLogin({...userLogin, password: e.target.value})} className={`w-full px-4 py-3.5 rounded-xl border outline-none font-medium ${darkMode ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-white border-slate-200'}`} placeholder="••••••" />
            </div>
            
            {loginError && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm font-bold text-center">{loginError}</div>}

            <button type="submit" disabled={processing} className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl font-bold shadow-xl shadow-indigo-500/30 transform hover:scale-[1.02] active:scale-95 transition-all">
                {processing ? 'Verificando...' : 'Iniciar Sesión'}
            </button>
          </form>
          {/* Se eliminaron los comentarios con credenciales para seguridad */}
        </div>
      </div>
    );
  }

  // --- VISTA DEL DASHBOARD ---
  return (
    <div className={`min-h-screen font-sans transition-all duration-700 selection:bg-indigo-500 selection:text-white ${darkMode ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* FONDO AURORA BOREAL */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className={`absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full blur-[120px] opacity-40 animate-pulse duration-[10s] ${darkMode ? 'bg-indigo-900' : 'bg-cyan-200'}`}></div>
        <div className={`absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full blur-[120px] opacity-40 animate-pulse duration-[8s] delay-1000 ${darkMode ? 'bg-fuchsia-900' : 'bg-blue-300'}`}></div>
        <div className={`absolute top-[20%] left-[30%] w-[40%] h-[40%] rounded-full blur-[100px] opacity-30 animate-pulse duration-[12s] delay-500 ${darkMode ? 'bg-violet-900' : 'bg-indigo-200'}`}></div>
      </div>

      {/* Toast */}
      <div className={`fixed top-8 right-8 z-[100] transition-all duration-500 transform ${toast.show ? 'translate-x-0 opacity-100' : 'translate-x-20 opacity-0'}`}>
        <div className={`px-6 py-4 rounded-2xl shadow-2xl backdrop-blur-xl border border-white/20 flex items-center gap-4 font-bold text-white ${toast.type === 'error' ? 'bg-red-500/90' : toast.type === 'warning' ? 'bg-amber-500/90' : 'bg-emerald-500/90'}`}>{toast.msg}</div>
      </div>

      {/* Navbar con LOGOUT */}
      <nav className={`sticky top-4 mx-4 md:mx-auto max-w-7xl z-20 rounded-2xl border backdrop-blur-xl transition-all shadow-sm ${darkMode ? 'bg-slate-900/60 border-slate-700/50' : 'bg-white/60 border-white/50'}`}>
        <div className="px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-500/30">G</div>
            <div><h1 className="font-bold text-xl tracking-tight leading-none">Gestión<span className="text-indigo-500">Talento</span></h1><p className={`text-[10px] font-bold uppercase tracking-widest ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Dashboard MVP</p></div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setDarkMode(!darkMode)} className={`p-3 rounded-xl transition-all ${darkMode ? 'bg-slate-800/80 text-yellow-400 hover:bg-slate-700' : 'bg-white/80 text-slate-500 hover:bg-white shadow-sm'}`}>{darkMode ? <Icons.Sun /> : <Icons.Moon />}</button>
            <button onClick={handleLogout} className={`px-4 py-2 text-xs font-bold uppercase tracking-wide rounded-xl border ${darkMode ? 'border-red-500/30 text-red-400 hover:bg-red-500/10' : 'border-red-200 text-red-500 hover:bg-red-50'}`}>Salir</button>
            <button onClick={() => openModal()} className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-3 rounded-xl font-bold shadow-xl shadow-indigo-500/20 transition-transform active:scale-95 flex items-center gap-2"><Icons.Add /> <span>Nuevo</span></button>
          </div>
        </div>
      </nav>

      {/* CONTENIDO PRINCIPAL */}
      <main className="max-w-7xl mx-auto px-6 py-8 relative z-10 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <GlassCard title="Total Personal" value={stats.total} icon={<Icons.Users />} subtitle="Ver lista completa" isActive={activeFilter === 'all'} onClick={() => setActiveFilter('all')} theme={{ gradient: 'from-blue-500 to-cyan-500', shadowColor: 'blue', iconBg: 'bg-blue-50', iconColor: 'text-blue-600', accentBg: 'bg-blue-500' }} darkMode={darkMode} />
          <GlassCard title="Edad Promedio" value={`${stats.avgAge} años`} icon={<Icons.Cake />} subtitle="Ordenar por edad" isActive={activeFilter === 'sortAge'} onClick={() => setActiveFilter('sortAge')} theme={{ gradient: 'from-violet-500 to-fuchsia-500', shadowColor: 'violet', iconBg: 'bg-violet-50', iconColor: 'text-violet-600', accentBg: 'bg-violet-500' }} darkMode={darkMode} />
          <GlassCard title="Riesgo Alto (+51)" value={stats.critical} icon={<Icons.Warn />} subtitle="Filtrar vulnerables" isActive={activeFilter === 'risk'} onClick={() => setActiveFilter('risk')} theme={{ gradient: 'from-rose-500 to-orange-500', shadowColor: 'rose', iconBg: 'bg-rose-50', iconColor: 'text-rose-600', accentBg: 'bg-rose-500' }} darkMode={darkMode} />
        </div>

        <div className={`rounded-[30px] shadow-sm overflow-hidden transition-all border backdrop-blur-xl ${darkMode ? 'bg-slate-800/40 border-slate-700/50' : 'bg-white/70 border-white/60'}`}>
          <div className={`p-8 border-b flex flex-col sm:flex-row justify-between items-center gap-6 ${darkMode ? 'border-slate-700/50' : 'border-slate-100'}`}>
            <div><h2 className="font-bold text-2xl flex items-center gap-2"><Icons.Filter /> {activeFilter === 'all' ? 'Base de Datos' : activeFilter === 'risk' ? '⚠️ Análisis de Riesgo' : '🔢 Ordenado por Edad'}</h2><p className={`text-sm mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Mostrando {paginatedData.length} resultados</p></div>
            <div className={`relative w-full sm:w-80 group transition-all`}><div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}><Icons.Search /></div><input type="text" placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} className={`w-full pl-12 pr-4 py-3.5 rounded-2xl border-2 outline-none font-medium transition-all backdrop-blur-sm ${darkMode ? 'bg-slate-900/50 border-slate-700 focus:border-indigo-500 text-white placeholder-slate-500' : 'bg-white/50 border-white focus:bg-white focus:border-indigo-500 focus:shadow-lg focus:shadow-indigo-100 text-slate-800'}`} /></div>
          </div>

          <div className="overflow-x-auto min-h-[400px]">
            <table className="w-full text-left border-collapse">
              <thead className={`${darkMode ? 'bg-slate-900/30 text-slate-400' : 'bg-slate-50/50 text-slate-500'} text-xs uppercase font-bold tracking-widest`}>
                <tr><th className="px-8 py-6"><div className="flex items-center gap-2"><Icons.User /> Colaborador</div></th><th className="px-8 py-6">Diagnóstico</th><th className="px-8 py-6">Detalles</th><th className="px-8 py-6 text-center">Acciones</th></tr>
              </thead>
              <tbody className={`divide-y ${darkMode ? 'divide-slate-700/50' : 'divide-slate-100/50'}`}>
                {loading ? <tr><td colSpan="4" className="p-20 text-center opacity-50">Cargando...</td></tr> : 
                 paginatedData.length > 0 ? paginatedData.map((col) => {
                   const edad = col.edad || col.EDAD;
                   const risk = getRiskLevel(edad);
                   return (
                    <tr key={col.idcolaborador || col.IDCOLABORADOR} className={`group transition-all duration-300 ${darkMode ? 'hover:bg-slate-700/30' : 'hover:bg-white/50'}`}>
                      <td className="px-8 py-5"><div className="flex items-center gap-5"><div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shadow-sm bg-gradient-to-br ${darkMode ? 'from-indigo-900 to-slate-800 text-indigo-300' : 'from-indigo-100 to-purple-50 text-indigo-600'}`}>{(col.nombre || col.NOMBRE).charAt(0)}{(col.apellido || col.APELLIDO).charAt(0)}</div><div><div className={`font-bold text-base ${darkMode ? 'text-white' : 'text-slate-800'}`}>{col.nombre || col.NOMBRE} {col.apellido || col.APELLIDO}</div><div className={`text-xs font-semibold mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{col.profesion || col.PROFESION}</div></div></div></td>
                      <td className="px-8 py-5"><div className="flex flex-col items-start gap-2"><span className={`font-bold text-sm ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{edad} años</span><button onClick={() => handleRiskAnalysis(edad)} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide border transition-all hover:shadow-sm ${risk.container}`}><span className={`w-2 h-2 rounded-full ${risk.dot}`}></span>{risk.label}</button></div></td>
                      <td className="px-8 py-5 text-sm opacity-80"><div className="font-medium flex items-center gap-2"><Icons.Map /> {col.direccion || col.DIRECCION}</div><div className="text-xs opacity-60 mt-1 flex items-center gap-2"><Icons.Heart /> {col.estadocivil || col.ESTADOCIVIL}</div></td>
                      <td className="px-8 py-5">
                        <div className="flex justify-center gap-3 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all translate-y-2 sm:group-hover:translate-y-0">
                          <div className="group/tooltip relative"><button onClick={() => openModal(col)} className="p-2.5 rounded-xl text-indigo-500 bg-indigo-50/50 hover:bg-indigo-500 hover:text-white transition-colors shadow-sm"><Icons.Edit /></button><span className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-800 text-white text-[10px] font-bold rounded opacity-0 group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Editar</span></div>
                          <div className="group/tooltip relative"><button onClick={() => handleDelete(col.idcolaborador || col.IDCOLABORADOR)} className="p-2.5 rounded-xl text-rose-500 bg-rose-50/50 hover:bg-rose-500 hover:text-white transition-colors shadow-sm"><Icons.Trash /></button><span className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-rose-600 text-white text-[10px] font-bold rounded opacity-0 group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Eliminar</span></div>
                        </div>
                      </td>
                    </tr>
                   );
                }) : <tr><td colSpan="4" className="p-20 text-center opacity-50">No hay datos.</td></tr>}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className={`px-8 py-6 border-t flex justify-between items-center ${darkMode ? 'border-slate-700/50' : 'border-slate-100/50'}`}>
              <span className="text-xs font-bold opacity-50 uppercase">Página {currentPage} de {totalPages}</span>
              <div className="flex gap-2"><button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all ${darkMode ? 'bg-slate-800 hover:bg-slate-700 disabled:opacity-30' : 'bg-white hover:bg-white/80 border border-white disabled:opacity-50'}`}>Anterior</button><button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all ${darkMode ? 'bg-slate-800 hover:bg-slate-700 disabled:opacity-30' : 'bg-white hover:bg-white/80 border border-white disabled:opacity-50'}`}>Siguiente</button></div>
            </div>
          )}
        </div>
      </main>

     {/* --- FOOTER Jz.Dev --- */}
      <footer className="mt-12 pb-8 text-center relative z-10">
        {/* Texto "DESARROLLADO POR" con estilo mejorado */}
        <p className="text-xs font-black tracking-[0.3em] uppercase mb-2 opacity-80 bg-clip-text text-transparent bg-gradient-to-r from-indigo-300 to-purple-300">
          Desarrollado por
        </p>
        
        {/* Enlace Jz.Dev (se mantiene igual de brillante) */}
        <a 
          href="https://german210522.github.io/PersonalWeb2/index.html"
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-block text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:to-pink-400 transition-all duration-300 transform hover:scale-110 hover:drop-shadow-[0_0_15px_rgba(168,85,247,0.5)] cursor-pointer"
        >
          Jz.Dev
        </a>
      </footer>
      

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)}></div>
          <div className={`relative w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-fade-in-up border backdrop-blur-2xl ${darkMode ? 'bg-slate-900/80 border-slate-700' : 'bg-white/90 border-white'}`}>
            <div className={`px-8 py-6 border-b flex justify-between items-center ${darkMode ? 'border-slate-700/50' : 'border-slate-100/50'}`}><h3 className="font-bold text-xl">{isEditing ? "Editar Perfil" : "Nuevo Talento"}</h3><button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">&times;</button></div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-5"><InputIcon label="Nombre" name="nombre" value={form.nombre} onChange={(e) => handleNameInput(e, 'nombre')} darkMode={darkMode} icon={<Icons.User />} required /><InputIcon label="Apellido" name="apellido" value={form.apellido} onChange={(e) => handleNameInput(e, 'apellido')} darkMode={darkMode} icon={<Icons.User />} required /></div>
              <div className="grid grid-cols-3 gap-5"><div className="col-span-1"><InputIcon label="Edad" type="number" name="edad" value={form.edad} onChange={e => setForm({...form, edad: e.target.value})} darkMode={darkMode} icon={<Icons.Cake />} required /></div><div className="col-span-2"><InputIcon label="Profesión" name="profesion" value={form.profesion} onChange={handleJobInput} darkMode={darkMode} icon={<Icons.Briefcase />} /></div></div>
              <InputIcon label="Dirección" name="direccion" value={form.direccion} onChange={handleAddressInput} darkMode={darkMode} icon={<Icons.Map />} />
              <div className="space-y-1.5"><label className={`text-xs font-bold uppercase tracking-wide ml-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Estado Civil</label><div className="relative group"><div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}><Icons.Heart /></div><select name="estadocivil" value={form.estadocivil} onChange={e => setForm({...form, estadocivil: e.target.value})} className={`w-full pl-10 pr-4 py-3.5 rounded-xl border-2 outline-none font-medium transition-all ${darkMode ? 'bg-slate-900/50 border-slate-700 text-white' : 'bg-white border-slate-100 focus:bg-white focus:border-indigo-500'}`}><option value="">Seleccionar...</option><option value="Soltero">Soltero/a</option><option value="Casado">Casado/a</option><option value="Divorciado">Divorciado/a</option></select></div></div>
              <div className="pt-2 flex gap-4"><button type="button" onClick={() => setIsModalOpen(false)} className={`flex-1 py-4 rounded-xl font-bold transition-all ${darkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-500'}`}>Cancelar</button><button type="submit" disabled={processing} className="flex-1 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl font-bold shadow-xl shadow-indigo-500/30 transform hover:scale-[1.02] active:scale-95 transition-all">{processing ? 'Guardando...' : (isEditing ? 'Guardar' : 'Registrar')}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;