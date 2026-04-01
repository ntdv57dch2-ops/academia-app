import { useState, useEffect } from "react";
const HORA_LIMITE = "09:00";
const MAX_POR_HORA = 7;
const HORARIOS = ["08:00","09:00","10:00","11:00","16:00","17:00","18:00","19:00","20:00"];
const DAYS_ES = ["Dom","Lun","Mar","Mie","Jue","Vie","Sab"];
const MONTHS_ES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function getNextDays(n) {
  const days = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }
  return days;
}

function formatDate(date) {
  return date.getFullYear() + "-" + String(date.getMonth()+1).padStart(2,"0") + "-" + String(date.getDate()).padStart(2,"0");
}

function getHoraLimiteMs(date) {
  const parts = HORA_LIMITE.split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

function isRegistrationOpen(date, type) {
  const now = new Date();
  const limiteMs = getHoraLimiteMs(date);
  const hace24h = limiteMs - 24 * 60 * 60 * 1000;
  if (type === "ausente") {
    return now.getTime() >= hace24h && now.getTime() < limiteMs;
  }
  return now.getTime() >= hace24h;
}

const initialState = {};

export default function AcademiaApp() {
  const [screen, setScreen] = useState("login");
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [db, setDb] = useState(initialState);
  const [loginName, setLoginName] = useState("");
  const [loginRole, setLoginRole] = useState("alumno");
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState("asistir");

  useEffect(() => {
    const t = setInterval(() => {}, 10000);
    return () => clearInterval(t);
  }, []);

  function showToast(msg, type) {
    setToast({ msg, type: type || "ok" });
    setTimeout(() => setToast(null), 3000);
  }

  function handleLogin() {
    if (!loginName.trim()) return;
    setUser(loginName.trim());
    setRole(loginRole);
    setScreen("home");
  }

  function countPresentes(dateStr, hour) {
    return (db[dateStr] && db[dateStr][hour] && db[dateStr][hour].presentes) ? db[dateStr][hour].presentes.length : 0;
  }

  function getUserStatus(dateStr, hour) {
    const slot = db[dateStr] && db[dateStr][hour];
    if (!slot) return null;
    if (slot.presentes && slot.presentes.includes(user)) return "presente";
    if (slot.ausentes && slot.ausentes.includes(user)) return "ausente";
    return null;
  }

  function registerAsistencia(dateStr, hour, type) {
    const date = new Date(dateStr + "T12:00:00");
    if (!isRegistrationOpen(date, type)) {
      showToast("Fuera del horario de registro", "error");
      return;
    }
    if (type === "presente" && countPresentes(dateStr, hour) >= MAX_POR_HORA) {
      showToast("Esta hora esta llena (max " + MAX_POR_HORA + ")", "error");
      return;
    }
    setDb(function(prev) {
      const newDb = JSON.parse(JSON.stringify(prev));
      if (!newDb[dateStr]) newDb[dateStr] = {};
      if (!newDb[dateStr][hour]) newDb[dateStr][hour] = { presentes: [], ausentes: [] };
      const slot = newDb[dateStr][hour];
      slot.presentes = slot.presentes.filter(function(u) { return u !== user; });
      slot.ausentes = slot.ausentes.filter(function(u) { return u !== user; });
      if (type === "presente") slot.presentes.push(user);
      else slot.ausentes.push(user);
      return newDb;
    });
    showToast(type === "presente" ? "Apuntado correctamente" : "Ausencia registrada", "ok");
  }

  function cancelRegistro(dateStr, hour) {
    setDb(function(prev) {
      const newDb = JSON.parse(JSON.stringify(prev));
      if (!newDb[dateStr] || !newDb[dateStr][hour]) return prev;
      newDb[dateStr][hour].presentes = newDb[dateStr][hour].presentes.filter(function(u) { return u !== user; });
      newDb[dateStr][hour].ausentes = newDb[dateStr][hour].ausentes.filter(function(u) { return u !== user; });
      return newDb;
    });
    showToast("Registro cancelado", "ok");
  }

  const days = getNextDays(7);

  if (screen === "login") {
    return (
      <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#1a1a2e"}}>
        <div style={{background:"white",borderRadius:24,padding:"40px 32px",width:300,textAlign:"center"}}>
          <div style={{fontSize:56}}>🏋️</div>
          <h1 style={{margin:0,fontSize:28,fontWeight:800}}>Academia</h1>
          <p style={{color:"#888",marginBottom:24}}>Control de asistencia</p>
          <input
            style={{width:"100%",padding:"12px",borderRadius:12,border:"2px solid #eee",fontSize:16,boxSizing:"border-box",marginBottom:16}}
            placeholder="Tu nombre"
            value={loginName}
            onChange={function(e){setLoginName(e.target.value);}}
          />
          <div style={{display:"flex",gap:8,marginBottom:16}}>
            {["alumno","admin"].map(function(r){
              return (
                <button key={r}
                  style={{flex:1,padding:10,borderRadius:10,border:"2px solid",borderColor:loginRole===r?"#1a1a2e":"#eee",background:loginRole===r?"#1a1a2e":"white",color:loginRole===r?"white":"#666",cursor:"pointer",fontWeight:600}}
                  onClick={function(){setLoginRole(r);}}>
                  {r === "alumno" ? "Alumno" : "Admin"}
                </button>
              );
            })}
          </div>
          <button style={{width:"100%",padding:14,borderRadius:12,border:"none",background:"#1a1a2e",color:"white",fontSize:16,fontWeight:700,cursor:"pointer"}} onClick={handleLogin}>
            Entrar
          </button>
        </div>
      </div>
    );
  }

  if (screen === "admin") {
    return (
      <div style={{maxWidth:480,margin:"0 auto",minHeight:"100vh",background:"#f0f2f5",fontFamily:"sans-serif"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 20px",background:"#1a1a2e",color:"white"}}>
          <button style={{background:"none",border:"none",color:"white",cursor:"pointer"}} onClick={function(){setScreen("home");}}>Volver</button>
          <span style={{fontWeight:800}}>Panel Admin</span>
          <span/>
        </div>
        <div style={{padding:16}}>
          <p style={{color:"#666",fontSize:14}}>Hora limite: <b>{HORA_LIMITE}</b> · Max por hora: <b>{MAX_POR_HORA}</b></p>
          {days.map(function(day){
            const dateStr = formatDate(day);
            const slots = db[dateStr] || {};
            return (
              <div key={dateStr} style={{background:"white",borderRadius:14,padding:16,marginBottom:12}}>
                <div style={{fontWeight:800,fontSize:16,marginBottom:10}}>{DAYS_ES[day.getDay()]} {day.getDate()} {MONTHS_ES[day.getMonth()]}</div>
                {HORARIOS.map(function(h){
                  const presentes = (slots[h] && slots[h].presentes) || [];
                  const ausentes = (slots[h] && slots[h].ausentes) || [];
                  if (presentes.length === 0 && ausentes.length === 0) return null;
                  return (
                    <div key={h} style={{borderTop:"1px solid #f0f0f0",paddingTop:8,marginTop:8}}>
                      <div style={{fontWeight:700,color:"#533483"}}>{h}</div>
                      {presentes.length > 0 && <div style={{fontSize:13,marginTop:4}}>Presentes ({presentes.length}/{MAX_POR_HORA}): {presentes.join(", ")}</div>}
                      {ausentes.length > 0 && <div style={{fontSize:13,marginTop:4,color:"#f39c12"}}>Ausentes: {ausentes.join(", ")}</div>}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div style={{maxWidth:480,margin:"0 auto",minHeight:"100vh",background:"#f0f2f5",fontFamily:"sans-serif",paddingBottom:40}}>
      {toast && (
        <div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:toast.type==="error"?"#e74c3c":"#27ae60",color:"white",padding:"12px 24px",borderRadius:12,fontWeight:700,zIndex:999}}>
          {toast.msg}
        </div>
      )}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 20px",background:"#1a1a2e",color:"white"}}>
        <span style={{fontSize:13}}>👤 {user}</span>
        <span style={{fontWeight:800,fontSize:18}}>Academia</span>
        {role === "admin"
          ? <button style={{background:"#f39c12",border:"none",color:"white",padding:"6px 12px",borderRadius:8,fontSize:12,cursor:"pointer",fontWeight:700}} onClick={function(){setScreen("admin");}}>Admin</button>
          : <button style={{background:"rgba(255,255,255,0.15)",border:"none",color:"white",padding:"6px 12px",borderRadius:8,fontSize:12,cursor:"pointer"}} onClick={function(){setScreen("login");}}>Salir</button>
        }
      </div>
      <div style={{background:"#fff3cd",padding:"10px 20px",fontSize:13,color:"#856404"}}>
        Hora limite: <b>{HORA_LIMITE}</b> · Registro abre <b>24h antes</b>
      </div>
      <div style={{display:"flex",margin:"16px 16px 0",borderRadius:12,overflow:"hidden",border:"2px solid #1a1a2e"}}>
        <button style={{flex:1,padding:12,border:"none",background:activeTab==="asistir"?"#1a1a2e":"white",color:activeTab==="asistir"?"white":"#1a1a2e",fontSize:15,fontWeight:600,cursor:"pointer"}} onClick={function(){setActiveTab("asistir");}}>Voy a ir</button>
        <button style={{flex:1,padding:12,border:"none",background:activeTab==="ausente"?"#1a1a2e":"white",color:activeTab==="ausente"?"white":"#1a1a2e",fontSize:15,fontWeight:600,cursor:"pointer"}} onClick={function(){setActiveTab("ausente");}}>No voy</button>
      </div>
      <div style={{display:"flex",gap:8,padding:"16px 16px 8px",overflowX:"auto"}}>
        {days.map(function(day){
          const dateStr = formatDate(day);
          const isSelected = selectedDay === dateStr;
          return (
            <button key={dateStr}
              style={{minWidth:52,padding:"10px 6px",borderRadius:12,border:"2px solid",borderColor:isSelected?"#1a1a2e":"#ddd",background:isSelected?"#1a1a2e":"white",color:isSelected?"white":"black",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2}}
              onClick={function(){setSelectedDay(dateStr);}}>
              <span style={{fontSize:11,fontWeight:600,opacity:0.7}}>{DAYS_ES[day.getDay()]}</span>
              <span style={{fontSize:18,fontWeight:800}}>{day.getDate()}</span>
            </button>
          );
        })}
      </div>
      {selectedDay && (
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,padding:"12px 16px"}}>
          {HORARIOS.map(function(hour){
            const count = countPresentes(selectedDay, hour);
            const full = count >= MAX_POR_HORA;
            const status = getUserStatus(selectedDay, hour);
            const date = new Date(selectedDay + "T12:00:00");
            const open = isRegistrationOpen(date, activeTab === "ausente" ? "ausente" : "presente");
            let bg = "#f8f9fa";
            let border = "2px solid #e9ecef";
            if (status === "presente") { bg = "#d4edda"; border = "2px solid #27ae60"; }
            if (status === "ausente") { bg = "#ffeeba"; border = "2px solid #f39c12"; }
            return (
              <div key={hour} style={{borderRadius:14,padding:14,background:bg,border:border,display:"flex",flexDirection:"column",gap:6}}>
                <div style={{fontSize:20,fontWeight:800}}>{hour}</div>
                <div style={{fontSize:12,color:"#666"}}>{count}/{MAX_POR_HORA} alumnos</div>
                <div style={{height:4,background:"#e9ecef",borderRadius:2,overflow:"hidden"}}>
                  <div style={{width:((count/MAX_POR_HORA)*100)+"%",height:"100%",background:full?"#e74c3c":"#27ae60",borderRadius:2}}/>
                </div>
                {status ? (
                  <button style={{padding:8,borderRadius:8,border:"2px solid #e74c3c",background:"white",color:"#e74c3c",fontSize:12,fontWeight:700,cursor:"pointer"}} onClick={function(){cancelRegistro(selectedDay, hour);}}>
                    Cancelar
                  </button>
                ) : (
                  <button
                    style={{padding:8,borderRadius:8,border:"none",background:"#1a1a2e",color:"white",fontSize:12,fontWeight:700,cursor:"pointer",opacity:(!open||(full&&activeTab==="asistir"))?0.4:1}}
                    disabled={!open||(full&&activeTab==="asistir")}
                    onClick={function(){registerAsistencia(selectedDay, hour, activeTab==="asistir"?"presente":"ausente");}}>
                    {!open ? "Cerrado" : (full && activeTab==="asistir") ? "Lleno" : activeTab==="asistir" ? "Apuntarme" : "No voy"}
                  </button>
                )}
                {status && (
                  <div style={{fontSize:11,fontWeight:700,textAlign:"center",color:status==="presente"?"#27ae60":"#f39c12"}}>
                    {status === "presente" ? "Apuntado" : "Ausencia registrada"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {!selectedDay && (
        <div style={{textAlign:"center",padding:40,color:"#aaa"}}>Selecciona un dia para ver los horarios</div>
      )}
    </div>
  );
}