import { useState, useEffect, useRef } from "react";

// ── Palette & tokens ──────────────────────────────────────────────────────────
const C = {
  navy:    "#050d1a",
  navyMid: "#0a1628",
  navyLt:  "#0f2040",
  card:    "#0c1a2e",
  border:  "rgba(255,255,255,0.07)",
  green:   "#00e676",
  greenDim:"#00b35a",
  red:     "#ff1744",
  redDim:  "#c4001a",
  amber:   "#ffab00",
  white:   "#ffffff",
  grey:    "#8a9bb5",
  greyLt:  "#c2cfe0",
};

// ── Simulated data ─────────────────────────────────────────────────────────────
const ZONES = [
  { id:1, name:"Lac 1",         score:88, color:C.green,  x:72, y:18 },
  { id:2, name:"Centre-Ville",  score:62, color:C.amber,  x:44, y:38 },
  { id:3, name:"La Marsa",      score:91, color:C.green,  x:80, y:12 },
  { id:4, name:"Bab Souika",    score:41, color:C.red,    x:38, y:48 },
  { id:5, name:"Ariana",        score:74, color:C.green,  x:60, y:24 },
  { id:6, name:"El Menzah",     score:83, color:C.green,  x:66, y:30 },
  { id:7, name:"Ettadhamen",    score:33, color:C.red,    x:28, y:34 },
  { id:8, name:"Cité Olympique",score:56, color:C.amber,  x:52, y:42 },
];

const ALERTS = [
  { id:1, type:"theft",      area:"Bab Souika",    time:"22 min ago", icon:"⚠️", urgent:true  },
  { id:2, type:"harassment", area:"Centre-Ville",  time:"1h ago",     icon:"🔴", urgent:true  },
  { id:3, type:"poor lighting",area:"Ettadhamen",  time:"2h ago",     icon:"💡", urgent:false },
  { id:4, type:"suspicious", area:"Cité Olympique",time:"3h ago",     icon:"👁️", urgent:false },
];

const ROUTES = [
  { id:1, label:"Safest",  score:94, mins:18, km:2.4, color:C.green, tag:"Recommended" },
  { id:2, label:"Balanced",score:71, mins:12, km:1.8, color:C.amber, tag:"Moderate Risk" },
  { id:3, label:"Fastest", score:48, mins:8,  km:1.2, color:C.red,   tag:"Avoid at night" },
];

const CONTACTS = [
  { id:1, name:"Sana",    rel:"Sister",  avatar:"S", online:true  },
  { id:2, name:"Karim",   rel:"Friend",  avatar:"K", online:true  },
  { id:3, name:"Mamma",   rel:"Mother",  avatar:"M", online:false },
];

// ── Shared UI atoms ────────────────────────────────────────────────────────────
function Pill({ children, color=C.green }) {
  return (
    <span style={{
      background: `${color}22`, color, border:`1px solid ${color}44`,
      borderRadius:99, padding:"2px 10px", fontSize:11, fontWeight:700,
      letterSpacing:"0.06em", textTransform:"uppercase",
    }}>{children}</span>
  );
}

function ScoreRing({ score, size=56 }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const col = score >= 75 ? C.green : score >= 50 ? C.amber : C.red;
  return (
    <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={`${col}22`} strokeWidth={6}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={col} strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{transition:"stroke-dasharray 1s ease"}}/>
      <text x={size/2} y={size/2+1} textAnchor="middle" dominantBaseline="middle"
        fill={col} fontSize={13} fontWeight={800} style={{transform:"rotate(90deg)",transformOrigin:"center"}}>
        {score}
      </text>
    </svg>
  );
}

function BottomNav({ active, setScreen }) {
  const items = [
    { id:"home",     icon:"🗺️",  label:"Map"      },
    { id:"routes",   icon:"🧭",  label:"Routes"   },
    { id:"tracking", icon:"📍",  label:"Tracking" },
    { id:"alerts",   icon:"🔔",  label:"Alerts"   },
    { id:"profile",  icon:"👤",  label:"Profile"  },
  ];
  return (
    <nav style={{
      position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)",
      width:"100%", maxWidth:430, background:"rgba(5,13,26,0.95)",
      backdropFilter:"blur(20px)", borderTop:`1px solid ${C.border}`,
      display:"flex", justifyContent:"space-around", padding:"10px 0 20px",
      zIndex:100,
    }}>
      {items.map(it => (
        <button key={it.id} onClick={()=>setScreen(it.id)} style={{
          display:"flex", flexDirection:"column", alignItems:"center", gap:3,
          background:"none", border:"none", cursor:"pointer",
          color: active===it.id ? C.green : C.grey,
          transition:"all .2s",
        }}>
          <span style={{fontSize:22}}>{it.icon}</span>
          <span style={{fontSize:10, fontWeight:600, letterSpacing:"0.05em"}}>{it.label}</span>
          {active===it.id && (
            <span style={{width:4,height:4,borderRadius:99,background:C.green,marginTop:1}}/>
          )}
        </button>
      ))}
    </nav>
  );
}

function SOSButton({ onClick }) {
  return (
    <button onClick={onClick} style={{
      position:"fixed", bottom:90, right:20, zIndex:200,
      width:60, height:60, borderRadius:99,
      background:`linear-gradient(135deg,${C.red},${C.redDim})`,
      border:"none", cursor:"pointer", color:"white",
      fontSize:13, fontWeight:900, letterSpacing:"0.06em",
      boxShadow:`0 0 0 4px ${C.red}44, 0 8px 24px ${C.red}66`,
      animation:"pulse 2s infinite",
    }}>SOS</button>
  );
}

// ── Map Canvas (SVG pseudo-map) ────────────────────────────────────────────────
function MapCanvas({ onZoneClick, highlightRoute=false }) {
  const [tick, setTick] = useState(0);
  useEffect(()=>{ const t=setInterval(()=>setTick(v=>v+1),1200); return()=>clearInterval(t); },[]);
  return (
    <svg viewBox="0 0 100 80" style={{width:"100%",height:"100%",display:"block"}}>
      {/* Background grid */}
      <defs>
        <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M5 0L0 0 0 5" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="0.3"/>
        </pattern>
        <radialGradient id="glow-green" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.green} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={C.green} stopOpacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100" height="80" fill="url(#grid)"/>

      {/* Faux roads */}
      {[
        "M10,40 Q30,35 50,40 Q70,45 90,38",
        "M20,10 L20,70",
        "M50,5 L50,75",
        "M75,5 L75,75",
        "M5,25 L95,25",
        "M5,55 L95,55",
      ].map((d,i)=>(
        <path key={i} d={d} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5"
          strokeLinecap="round"/>
      ))}

      {/* Safe route highlight */}
      {highlightRoute && (
        <path d="M44,38 Q52,30 60,24 Q68,18 72,18" fill="none"
          stroke={C.green} strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray="3 2" opacity="0.9"
          style={{animation:"dash 1s linear infinite"}}/>
      )}

      {/* Zone blobs */}
      {ZONES.map(z=>(
        <g key={z.id} onClick={()=>onZoneClick&&onZoneClick(z)} style={{cursor:"pointer"}}>
          <circle cx={z.x} cy={z.y} r={8} fill={`${z.color}18`} stroke={`${z.color}55`}
            strokeWidth="0.8"/>
          <circle cx={z.x} cy={z.y} r={3} fill={z.color} opacity="0.9"/>
          <text x={z.x} y={z.y+6.5} textAnchor="middle" fill={C.greyLt}
            fontSize="3" fontWeight="600">{z.name}</text>
        </g>
      ))}

      {/* Alert pins */}
      {ALERTS.slice(0,2).map((a,i)=>{
        const z=ZONES.find(z=>z.name===a.area)||{x:40,y:48};
        return (
          <g key={a.id}>
            <circle cx={z.x} cy={z.y} r={tick%2===i?6:5}
              fill={`${C.red}33`} stroke={C.red} strokeWidth="0.8"
              style={{transition:"r .4s"}}/>
            <text x={z.x} y={z.y+1} textAnchor="middle" dominantBaseline="middle"
              fontSize="3.5">⚠</text>
          </g>
        );
      })}

      {/* User dot */}
      <circle cx="50" cy="55" r="3" fill={C.green}
        style={{filter:`drop-shadow(0 0 4px ${C.green})`}}/>
      <circle cx="50" cy="55" r={5+tick%3} fill="none" stroke={C.green}
        strokeWidth="0.5" opacity={0.5-tick%3*0.15}/>
    </svg>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// SCREENS
// ══════════════════════════════════════════════════════════════════════════════

// 1. Splash ────────────────────────────────────────────────────────────────────
function SplashScreen({ onDone }) {
  useEffect(()=>{ const t=setTimeout(onDone,2600); return()=>clearTimeout(t); },[onDone]);
  return (
    <div style={{
      height:"100%", display:"flex", flexDirection:"column",
      alignItems:"center", justifyContent:"center",
      background:`radial-gradient(ellipse at 40% 30%, #0a2040 0%, ${C.navy} 70%)`,
    }}>
      <style>{`
        @keyframes logoIn { from{opacity:0;transform:scale(.7)} to{opacity:1;transform:scale(1)} }
        @keyframes tagIn  { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:none} }
        @keyframes pulse  { 0%,100%{box-shadow:0 0 0 4px ${C.red}44,0 8px 24px ${C.red}66}
                            50%{box-shadow:0 0 0 10px ${C.red}22,0 12px 32px ${C.red}44} }
        @keyframes dash   { to{stroke-dashoffset:-10} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
        @keyframes spin   { to{transform:rotate(360deg)} }
        @keyframes blink  { 0%,100%{opacity:1} 50%{opacity:0.3} }
      `}</style>

      <div style={{animation:"logoIn .7s cubic-bezier(.34,1.56,.64,1) both"}}>
        <div style={{
          width:90, height:90, borderRadius:28,
          background:`linear-gradient(135deg,${C.navyLt},${C.card})`,
          border:`1.5px solid ${C.green}44`,
          display:"flex", alignItems:"center", justifyContent:"center",
          boxShadow:`0 0 40px ${C.green}33`,
          fontSize:44, marginBottom:24, marginLeft:"auto", marginRight:"auto",
        }}>🛡️</div>
      </div>

      <h1 style={{
        color:C.white, fontSize:32, fontWeight:900, letterSpacing:"-0.02em",
        margin:0, animation:"logoIn .8s .1s both",
        fontFamily:"Georgia, serif",
      }}>
        Safe<span style={{color:C.green}}>Walk</span>
      </h1>
      <p style={{
        color:C.grey, fontSize:13, margin:"6px 0 0",
        letterSpacing:"0.25em", textTransform:"uppercase",
        animation:"tagIn .7s .4s both",
      }}>Tunis · Smart Safety</p>

      <div style={{
        marginTop:64, display:"flex", gap:6,
        animation:"tagIn .7s .8s both",
      }}>
        {[0,1,2].map(i=>(
          <div key={i} style={{
            width:6, height:6, borderRadius:99,
            background: i===0 ? C.green : C.navyLt,
            border:`1px solid ${C.green}66`,
          }}/>
        ))}
      </div>
    </div>
  );
}

// 2. Login ─────────────────────────────────────────────────────────────────────
function LoginScreen({ setScreen }) {
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);

  function handleSubmit() {
    setLoading(true);
    setTimeout(()=>{ setLoading(false); setScreen("home"); }, 1200);
  }

  const inp = {
    width:"100%", padding:"14px 16px", borderRadius:14,
    background:C.navyLt, border:`1px solid ${C.border}`,
    color:C.white, fontSize:15, outline:"none",
    fontFamily:"inherit", boxSizing:"border-box",
  };

  return (
    <div style={{
      height:"100%", display:"flex", flexDirection:"column",
      background:`radial-gradient(ellipse at 60% 0%, #0d2545 0%, ${C.navy} 60%)`,
      padding:"60px 28px 40px", animation:"fadeUp .5s both",
    }}>
      <div style={{marginBottom:40}}>
        <div style={{fontSize:36, marginBottom:12}}>🛡️</div>
        <h2 style={{color:C.white,margin:0,fontSize:28,fontWeight:900,fontFamily:"Georgia,serif"}}>
          {mode==="login"?"Welcome back":"Join SafeWalk"}
        </h2>
        <p style={{color:C.grey,margin:"6px 0 0",fontSize:14}}>
          {mode==="login"?"Your city, safely navigated.":"Stay safe, stay connected."}
        </p>
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:14,flex:1}}>
        {mode==="signup" && (
          <input style={inp} placeholder="Full name" defaultValue=""/>
        )}
        <input style={inp} placeholder="Email or phone" defaultValue="sana@safewalk.tn"/>
        <input style={inp} type="password" placeholder="Password" defaultValue="••••••••"/>

        {mode==="login" && (
          <p style={{color:C.green,textAlign:"right",fontSize:13,margin:0,cursor:"pointer"}}>
            Forgot password?
          </p>
        )}

        <button onClick={handleSubmit} style={{
          width:"100%", padding:"16px", borderRadius:16, border:"none",
          background:`linear-gradient(135deg,${C.green},${C.greenDim})`,
          color:C.navy, fontSize:16, fontWeight:800, cursor:"pointer",
          marginTop:8, letterSpacing:"0.02em",
          opacity: loading ? 0.7 : 1, transition:"opacity .2s",
        }}>
          {loading ? "Verifying…" : mode==="login" ? "Sign In" : "Create Account"}
        </button>

        <div style={{display:"flex",alignItems:"center",gap:12,margin:"8px 0"}}>
          <div style={{flex:1,height:1,background:C.border}}/>
          <span style={{color:C.grey,fontSize:12}}>OR</span>
          <div style={{flex:1,height:1,background:C.border}}/>
        </div>

        <button onClick={handleSubmit} style={{
          width:"100%", padding:"14px", borderRadius:16,
          border:`1px solid ${C.border}`, background:C.navyLt,
          color:C.white, fontSize:14, fontWeight:600, cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center", gap:10,
        }}>
          <span>📱</span> Continue as Guest
        </button>
      </div>

      <p style={{color:C.grey,textAlign:"center",fontSize:13,marginTop:24}}>
        {mode==="login" ? "No account? " : "Have an account? "}
        <span style={{color:C.green,cursor:"pointer",fontWeight:700}}
          onClick={()=>setMode(mode==="login"?"signup":"login")}>
          {mode==="login" ? "Sign up free" : "Sign in"}
        </span>
      </p>
    </div>
  );
}

// 3. Home Map ──────────────────────────────────────────────────────────────────
function HomeScreen({ setScreen, setSOS }) {
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");

  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column",position:"relative"}}>

      {/* Search bar */}
      <div style={{
        position:"absolute", top:0, left:0, right:0, zIndex:50,
        padding:"16px 16px 0",
        background:"linear-gradient(to bottom, rgba(5,13,26,0.95) 60%, transparent)",
      }}>
        <div style={{
          display:"flex", alignItems:"center", gap:10,
          background:C.card, border:`1px solid ${C.border}`,
          borderRadius:16, padding:"12px 16px",
        }}>
          <span style={{fontSize:18}}>🔍</span>
          <input value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Where are you going tonight?"
            style={{flex:1,background:"none",border:"none",color:C.white,fontSize:14,
              outline:"none",fontFamily:"inherit"}}/>
        </div>

        {/* Quick stats */}
        <div style={{display:"flex",gap:10,marginTop:12,paddingBottom:8}}>
          {[
            { icon:"🟢", label:"14 Safe zones" },
            { icon:"🔴", label:"3 Alerts nearby" },
            { icon:"📍", label:"Cité Olympique" },
          ].map((s,i)=>(
            <div key={i} style={{
              background:`${C.navyLt}cc`, border:`1px solid ${C.border}`,
              borderRadius:99, padding:"5px 12px", fontSize:12, color:C.greyLt,
              display:"flex", alignItems:"center", gap:5, whiteSpace:"nowrap",
            }}>
              <span>{s.icon}</span><span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Map */}
      <div style={{flex:1,background:C.navyMid, position:"relative", overflow:"hidden"}}>
        <MapCanvas onZoneClick={setSelected}/>

        {/* Legend */}
        <div style={{
          position:"absolute", bottom:90, left:12,
          background:"rgba(5,13,26,0.85)", backdropFilter:"blur(10px)",
          border:`1px solid ${C.border}`, borderRadius:12, padding:"10px 14px",
        }}>
          {[{c:C.green,l:"Safe"},{c:C.amber,l:"Moderate"},{c:C.red,l:"Risky"}].map(x=>(
            <div key={x.l} style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
              <div style={{width:8,height:8,borderRadius:99,background:x.c}}/>
              <span style={{color:C.greyLt,fontSize:11}}>{x.l}</span>
            </div>
          ))}
        </div>

        {/* Route fab */}
        <button onClick={()=>setScreen("routes")} style={{
          position:"absolute", bottom:90, right:12,
          background:`linear-gradient(135deg,${C.green},${C.greenDim})`,
          border:"none", borderRadius:16, padding:"12px 18px",
          color:C.navy, fontSize:13, fontWeight:800, cursor:"pointer",
          boxShadow:`0 4px 20px ${C.green}44`,
        }}>🧭 Plan Route</button>
      </div>

      {/* Zone detail sheet */}
      {selected && (
        <div style={{
          position:"absolute", bottom:70, left:0, right:0, zIndex:60,
          background:C.card, borderTop:`1px solid ${C.border}`,
          borderRadius:"20px 20px 0 0", padding:"20px 20px 16px",
          animation:"fadeUp .3s both",
        }}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <h3 style={{color:C.white,margin:0,fontSize:18,fontWeight:800}}>{selected.name}</h3>
              <p style={{color:C.grey,margin:"4px 0 0",fontSize:13}}>Safety overview</p>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <ScoreRing score={selected.score}/>
              <button onClick={()=>setSelected(null)}
                style={{background:C.navyLt,border:"none",color:C.grey,
                  borderRadius:99,width:30,height:30,cursor:"pointer",fontSize:16}}>✕</button>
            </div>
          </div>
          <div style={{display:"flex",gap:10,marginTop:14}}>
            <button onClick={()=>setScreen("routes")} style={{
              flex:1, padding:"12px", borderRadius:12,
              background:`linear-gradient(135deg,${C.green},${C.greenDim})`,
              border:"none", color:C.navy, fontSize:13, fontWeight:800, cursor:"pointer",
            }}>Navigate Safely</button>
            <button onClick={()=>setScreen("alerts")} style={{
              flex:1, padding:"12px", borderRadius:12,
              background:C.navyLt, border:`1px solid ${C.border}`,
              color:C.white, fontSize:13, fontWeight:700, cursor:"pointer",
            }}>View Alerts</button>
          </div>
        </div>
      )}

      <SOSButton onClick={()=>setSOS(true)}/>
      <BottomNav active="home" setScreen={setScreen}/>
    </div>
  );
}

// 4. Route Selection ───────────────────────────────────────────────────────────
function RoutesScreen({ setScreen, setSOS }) {
  const [sel, setSel] = useState(0);
  const [confirmed, setConfirmed] = useState(false);

  if (confirmed) return (
    <div style={{
      height:"100%", display:"flex", flexDirection:"column",
      background:C.navy, padding:"60px 24px 40px",
      alignItems:"center", justifyContent:"center",
      animation:"fadeUp .4s both",
    }}>
      <div style={{fontSize:64,marginBottom:20}}>🛡️</div>
      <h2 style={{color:C.green,fontFamily:"Georgia,serif",fontSize:28,margin:0}}>
        Route Activated
      </h2>
      <p style={{color:C.grey,textAlign:"center",marginTop:10,lineHeight:1.6}}>
        Your safest route is ready.<br/>Stay aware and walk confidently.
      </p>
      <button onClick={()=>setScreen("tracking")} style={{
        marginTop:32, padding:"16px 40px", borderRadius:16,
        background:`linear-gradient(135deg,${C.green},${C.greenDim})`,
        border:"none", color:C.navy, fontSize:16, fontWeight:800, cursor:"pointer",
      }}>Start Navigation →</button>
      <button onClick={()=>setConfirmed(false)} style={{
        marginTop:16, background:"none", border:"none",
        color:C.grey, fontSize:14, cursor:"pointer",
      }}>← Change route</button>
    </div>
  );

  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column",background:C.navy}}>
      {/* Mini map */}
      <div style={{height:220,background:C.navyMid,position:"relative",flexShrink:0}}>
        <MapCanvas highlightRoute={true}/>
        <div style={{
          position:"absolute",top:16,left:16,right:16,
          display:"flex",justifyContent:"space-between",alignItems:"center",
        }}>
          <button onClick={()=>setScreen("home")} style={{
            background:"rgba(5,13,26,0.8)",border:`1px solid ${C.border}`,
            borderRadius:99, width:36,height:36, cursor:"pointer", color:C.white,fontSize:16,
          }}>←</button>
          <div style={{
            background:"rgba(5,13,26,0.8)",border:`1px solid ${C.border}`,
            borderRadius:99, padding:"6px 14px", color:C.greyLt, fontSize:12,
          }}>
            📍 Current → 🏁 Destination
          </div>
        </div>
      </div>

      {/* Route cards */}
      <div style={{flex:1,overflowY:"auto",padding:"20px 16px 100px"}}>
        <h3 style={{color:C.white,margin:"0 0 16px",fontSize:18,fontWeight:800}}>
          Choose your route
        </h3>

        {ROUTES.map((r,i)=>(
          <div key={r.id} onClick={()=>setSel(i)} style={{
            background: sel===i ? `${r.color}18` : C.card,
            border:`1.5px solid ${sel===i ? r.color : C.border}`,
            borderRadius:18, padding:"18px 16px", marginBottom:12,
            cursor:"pointer", transition:"all .25s",
          }}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                  <span style={{color:C.white,fontWeight:800,fontSize:16}}>{r.label}</span>
                  <Pill color={r.color}>{r.tag}</Pill>
                </div>
                <div style={{color:C.grey,fontSize:13}}>
                  {r.mins} min · {r.km} km
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <ScoreRing score={r.score} size={50}/>
                <div style={{
                  width:22,height:22,borderRadius:99,
                  border:`2px solid ${sel===i ? r.color : C.border}`,
                  background: sel===i ? r.color : "none",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  color:C.navy, fontSize:12, fontWeight:900,
                }}>
                  {sel===i ? "✓" : ""}
                </div>
              </div>
            </div>

            {/* Route bar */}
            <div style={{marginTop:12,height:4,borderRadius:99,background:`${C.navyLt}88`}}>
              <div style={{
                height:"100%",borderRadius:99,background:r.color,
                width:`${r.score}%`, transition:"width 1s ease",
              }}/>
            </div>
          </div>
        ))}

        <button onClick={()=>setConfirmed(true)} style={{
          width:"100%", padding:"16px", borderRadius:16, border:"none",
          background:`linear-gradient(135deg,${ROUTES[sel].color},${
            sel===0?C.greenDim:sel===1?"#cc8800":C.redDim
          })`,
          color: sel===2 ? C.white : C.navy,
          fontSize:16, fontWeight:800, cursor:"pointer", marginTop:8,
        }}>
          Confirm Route →
        </button>
      </div>
      <SOSButton onClick={()=>setSOS(true)}/>
      <BottomNav active="routes" setScreen={setScreen}/>
    </div>
  );
}

// 5. Live Tracking ─────────────────────────────────────────────────────────────
function TrackingScreen({ setScreen, setSOS }) {
  const [sharing, setSharing] = useState(false);
  const [step, setStep] = useState(0);
  const steps = ["Left home","Reaching safe zone","On main road","Arriving soon"];

  useEffect(()=>{
    if (!sharing) return;
    const t=setInterval(()=>setStep(v=>Math.min(v+1,steps.length-1)),3000);
    return()=>clearInterval(t);
  },[sharing]);

  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column",background:C.navy}}>
      <div style={{height:200,background:C.navyMid,position:"relative",flexShrink:0}}>
        <MapCanvas highlightRoute={true}/>
        {sharing && (
          <div style={{
            position:"absolute",top:12,left:"50%",transform:"translateX(-50%)",
            background:`${C.green}22`,border:`1px solid ${C.green}66`,
            borderRadius:99,padding:"6px 14px",display:"flex",alignItems:"center",gap:8,
          }}>
            <div style={{width:8,height:8,borderRadius:99,background:C.green,
              animation:"blink 1s infinite"}}/>
            <span style={{color:C.green,fontSize:12,fontWeight:700}}>LIVE SHARING</span>
          </div>
        )}
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"20px 16px 100px"}}>
        <h3 style={{color:C.white,margin:"0 0 4px",fontSize:20,fontWeight:900}}>Live Tracking</h3>
        <p style={{color:C.grey,margin:"0 0 20px",fontSize:13}}>Share your journey in real-time</p>

        {/* Progress */}
        {sharing && (
          <div style={{
            background:C.card,border:`1px solid ${C.border}`,
            borderRadius:18,padding:"18px",marginBottom:16,
            animation:"fadeUp .3s both",
          }}>
            <p style={{color:C.grey,fontSize:12,margin:"0 0 12px",textTransform:"uppercase",
              letterSpacing:"0.1em"}}>Journey progress</p>
            {steps.map((s,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
                <div style={{
                  width:24,height:24,borderRadius:99,flexShrink:0,
                  background: i<step ? C.green : i===step ? `${C.green}33` : C.navyLt,
                  border:`2px solid ${i<=step?C.green:C.border}`,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontSize:11,color:i<step?C.navy:i===step?C.green:C.grey,fontWeight:900,
                }}>{i<step?"✓":i===step?"●":""}</div>
                <span style={{color:i<=step?C.white:C.grey,fontSize:14,
                  fontWeight:i===step?700:400}}>{s}</span>
                {i===step&&<span style={{color:C.green,fontSize:12,marginLeft:"auto"}}>Now</span>}
              </div>
            ))}
          </div>
        )}

        {/* Contacts */}
        <p style={{color:C.grey,fontSize:12,margin:"0 0 10px",textTransform:"uppercase",
          letterSpacing:"0.1em"}}>Share with</p>
        {CONTACTS.map(c=>(
          <div key={c.id} style={{
            display:"flex",alignItems:"center",gap:14,
            background:C.card,border:`1px solid ${C.border}`,
            borderRadius:16,padding:"14px",marginBottom:10,
          }}>
            <div style={{
              width:44,height:44,borderRadius:99,
              background:`linear-gradient(135deg,${C.navyLt},${C.navyMid})`,
              border:`2px solid ${c.online?C.green:C.border}`,
              display:"flex",alignItems:"center",justifyContent:"center",
              color:C.white,fontWeight:900,fontSize:16,flexShrink:0,
            }}>{c.avatar}</div>
            <div style={{flex:1}}>
              <p style={{color:C.white,margin:0,fontWeight:700,fontSize:15}}>{c.name}</p>
              <p style={{color:C.grey,margin:"2px 0 0",fontSize:12}}>{c.rel} · {c.online?"Online":"Offline"}</p>
            </div>
            {sharing && c.online && (
              <Pill color={C.green}>Watching</Pill>
            )}
          </div>
        ))}

        <button onClick={()=>setSharing(!sharing)} style={{
          width:"100%", marginTop:12, padding:"16px", borderRadius:16, border:"none",
          background: sharing
            ? `linear-gradient(135deg,${C.red},${C.redDim})`
            : `linear-gradient(135deg,${C.green},${C.greenDim})`,
          color: sharing ? C.white : C.navy,
          fontSize:16, fontWeight:800, cursor:"pointer",
        }}>
          {sharing ? "🔴 Stop Sharing" : "📍 Start Live Sharing"}
        </button>
      </div>

      <SOSButton onClick={()=>setSOS(true)}/>
      <BottomNav active="tracking" setScreen={setScreen}/>
    </div>
  );
}

// 6. Community Alerts ──────────────────────────────────────────────────────────
function AlertsScreen({ setScreen, setSOS }) {
  const [reporting, setReporting] = useState(false);
  const [types] = useState(["Theft","Harassment","Poor lighting","Suspicious person","Other"]);
  const [picked, setPicked] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  function submit() {
    if (!picked) return;
    setSubmitted(true);
    setTimeout(()=>{ setSubmitted(false); setReporting(false); setPicked(null); },2000);
  }

  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column",background:C.navy}}>
      <div style={{padding:"56px 16px 16px",flexShrink:0}}>
        <h2 style={{color:C.white,margin:"0 0 4px",fontSize:22,fontWeight:900}}>
          Community Alerts
        </h2>
        <p style={{color:C.grey,margin:0,fontSize:13}}>
          Real-time safety reports from your community
        </p>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"0 16px 100px"}}>
        {/* Active alerts */}
        {ALERTS.map(a=>(
          <div key={a.id} style={{
            background: a.urgent ? `${C.red}0e` : C.card,
            border:`1px solid ${a.urgent?C.red+"44":C.border}`,
            borderRadius:18, padding:"16px", marginBottom:12,
          }}>
            <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
              <div style={{fontSize:24,flexShrink:0}}>{a.icon}</div>
              <div style={{flex:1}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{color:C.white,fontWeight:800,fontSize:15,textTransform:"capitalize"}}>
                    {a.type}
                  </span>
                  {a.urgent && <Pill color={C.red}>Urgent</Pill>}
                </div>
                <p style={{color:C.grey,margin:"4px 0 0",fontSize:13}}>
                  📍 {a.area} · {a.time}
                </p>
              </div>
            </div>
          </div>
        ))}

        {/* Zone scores */}
        <h3 style={{color:C.white,fontSize:16,fontWeight:800,margin:"16px 0 12px"}}>
          Zone Safety Scores
        </h3>
        {ZONES.sort((a,b)=>a.score-b.score).map(z=>(
          <div key={z.id} style={{
            display:"flex",alignItems:"center",gap:14,
            background:C.card,border:`1px solid ${C.border}`,
            borderRadius:14,padding:"12px 16px",marginBottom:8,
          }}>
            <ScoreRing score={z.score} size={44}/>
            <div style={{flex:1}}>
              <p style={{color:C.white,margin:0,fontWeight:700}}>{z.name}</p>
              <p style={{color:C.grey,margin:"2px 0 0",fontSize:12}}>
                {z.score>=75?"Low risk":z.score>=50?"Moderate risk":"High risk"}
              </p>
            </div>
          </div>
        ))}

        {/* Report button */}
        <button onClick={()=>setReporting(true)} style={{
          width:"100%", marginTop:16, padding:"16px", borderRadius:16, border:"none",
          background:`${C.amber}22`, border:`1px solid ${C.amber}55`,
          color:C.amber, fontSize:15, fontWeight:800, cursor:"pointer",
        }}>
          ⚠️ Report Unsafe Area
        </button>
      </div>

      {/* Report modal */}
      {reporting && (
        <div style={{
          position:"absolute",inset:0,background:"rgba(5,13,26,0.92)",
          display:"flex",flexDirection:"column",justifyContent:"flex-end",
          zIndex:150,animation:"fadeUp .3s both",
        }}>
          <div style={{
            background:C.card,borderRadius:"24px 24px 0 0",
            border:`1px solid ${C.border}`,padding:"24px 20px 40px",
          }}>
            <h3 style={{color:C.white,margin:"0 0 4px",fontSize:20,fontWeight:900}}>
              Report Incident
            </h3>
            <p style={{color:C.grey,margin:"0 0 20px",fontSize:13}}>
              Help keep your community safe
            </p>

            {submitted ? (
              <div style={{textAlign:"center",padding:"20px 0"}}>
                <div style={{fontSize:48}}>✅</div>
                <p style={{color:C.green,fontWeight:800,fontSize:18,margin:"12px 0 0"}}>
                  Report submitted
                </p>
                <p style={{color:C.grey,fontSize:13}}>Thank you for keeping Tunis safe.</p>
              </div>
            ) : (
              <>
                <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:20}}>
                  {types.map(t=>(
                    <button key={t} onClick={()=>setPicked(t)} style={{
                      padding:"10px 16px", borderRadius:99,
                      background: picked===t ? `${C.amber}22` : C.navyLt,
                      border:`1px solid ${picked===t?C.amber:C.border}`,
                      color: picked===t ? C.amber : C.grey,
                      fontSize:13, fontWeight:700, cursor:"pointer",
                    }}>{t}</button>
                  ))}
                </div>
                <div style={{display:"flex",gap:10}}>
                  <button onClick={()=>setReporting(false)} style={{
                    flex:1,padding:"14px",borderRadius:14,border:`1px solid ${C.border}`,
                    background:C.navyLt,color:C.grey,fontSize:14,fontWeight:700,cursor:"pointer",
                  }}>Cancel</button>
                  <button onClick={submit} style={{
                    flex:2,padding:"14px",borderRadius:14,border:"none",
                    background: picked
                      ? `linear-gradient(135deg,${C.amber},#cc8800)`
                      : C.navyLt,
                    color: picked?C.navy:C.grey,
                    fontSize:14,fontWeight:800,cursor:"pointer",
                  }}>Submit Report</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <SOSButton onClick={()=>setSOS(true)}/>
      <BottomNav active="alerts" setScreen={setScreen}/>
    </div>
  );
}

// 7. Profile ───────────────────────────────────────────────────────────────────
function ProfileScreen({ setScreen, setSOS }) {
  const items = [
    { icon:"🔔", label:"Notifications",   sub:"All alerts enabled"  },
    { icon:"📍", label:"Location Privacy",sub:"Contacts only"       },
    { icon:"🛡️", label:"Emergency Contacts",sub:"3 contacts set"   },
    { icon:"🌙", label:"Night Mode",       sub:"Auto-enabled"       },
    { icon:"📊", label:"My Safety Reports",sub:"2 reports this month"},
    { icon:"❓", label:"Help & Safety Tips",sub:"Stay informed"     },
  ];
  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column",background:C.navy}}>
      <div style={{
        padding:"56px 20px 24px",
        background:`linear-gradient(to bottom,${C.navyMid},${C.navy})`,
        borderBottom:`1px solid ${C.border}`,
        display:"flex",flexDirection:"column",alignItems:"center",
      }}>
        <div style={{
          width:72,height:72,borderRadius:99,
          background:`linear-gradient(135deg,${C.navyLt},${C.card})`,
          border:`2px solid ${C.green}`,
          display:"flex",alignItems:"center",justifyContent:"center",
          fontSize:30,marginBottom:14,
        }}>👩</div>
        <h3 style={{color:C.white,margin:0,fontSize:20,fontWeight:900}}>Sana Bouaziz</h3>
        <p style={{color:C.grey,margin:"4px 0 12px",fontSize:13}}>sana@safewalk.tn</p>
        <Pill color={C.green}>SafeWalker · Premium</Pill>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"16px 16px 100px"}}>
        {/* Stats */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:20}}>
          {[{n:"42",l:"Safe walks"},{n:"8",l:"km this week"},{n:"3",l:"Alerts shared"}].map(s=>(
            <div key={s.l} style={{
              background:C.card,border:`1px solid ${C.border}`,borderRadius:14,
              padding:"14px 10px",textAlign:"center",
            }}>
              <p style={{color:C.green,margin:0,fontSize:20,fontWeight:900}}>{s.n}</p>
              <p style={{color:C.grey,margin:"4px 0 0",fontSize:11}}>{s.l}</p>
            </div>
          ))}
        </div>

        {items.map((it,i)=>(
          <div key={i} style={{
            display:"flex",alignItems:"center",gap:14,
            background:C.card,border:`1px solid ${C.border}`,
            borderRadius:16,padding:"16px",marginBottom:10,cursor:"pointer",
          }}>
            <span style={{fontSize:22,flexShrink:0}}>{it.icon}</span>
            <div style={{flex:1}}>
              <p style={{color:C.white,margin:0,fontWeight:700,fontSize:14}}>{it.label}</p>
              <p style={{color:C.grey,margin:"2px 0 0",fontSize:12}}>{it.sub}</p>
            </div>
            <span style={{color:C.grey,fontSize:18}}>›</span>
          </div>
        ))}

        <button onClick={()=>setScreen("login")} style={{
          width:"100%",marginTop:16,padding:"14px",borderRadius:16,
          background:`${C.red}18`,border:`1px solid ${C.red}44`,
          color:C.red,fontSize:14,fontWeight:800,cursor:"pointer",
        }}>Sign Out</button>
      </div>

      <SOSButton onClick={()=>setSOS(true)}/>
      <BottomNav active="profile" setScreen={setScreen}/>
    </div>
  );
}

// 8. SOS overlay ───────────────────────────────────────────────────────────────
function SOSOverlay({ onClose }) {
  const [countdown, setCountdown] = useState(5);
  const [sent, setSent] = useState(false);

  useEffect(()=>{
    if (sent) return;
    const t=setInterval(()=>{
      setCountdown(v=>{
        if(v<=1){ clearInterval(t); setSent(true); return 0; }
        return v-1;
      });
    },1000);
    return()=>clearInterval(t);
  },[sent]);

  return (
    <div style={{
      position:"fixed",inset:0,zIndex:500,
      background:"rgba(5,13,26,0.97)",
      display:"flex",flexDirection:"column",
      alignItems:"center",justifyContent:"center",
      animation:"fadeUp .3s both",
    }}>
      {sent ? (
        <>
          <div style={{fontSize:72,marginBottom:20}}>🚨</div>
          <h2 style={{color:C.red,fontFamily:"Georgia,serif",fontSize:28,margin:0,
            fontWeight:900}}>Help is coming</h2>
          <p style={{color:C.greyLt,textAlign:"center",margin:"14px 0",lineHeight:1.6,
            maxWidth:260}}>
            Your location has been shared with your emergency contacts and local authorities.
          </p>
          <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:10,width:"80%"}}>
            {CONTACTS.filter(c=>c.online).map(c=>(
              <div key={c.id} style={{
                background:`${C.green}18`,border:`1px solid ${C.green}44`,
                borderRadius:14,padding:"12px 16px",
                display:"flex",alignItems:"center",gap:12,
              }}>
                <div style={{width:36,height:36,borderRadius:99,background:C.navyLt,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontWeight:900,color:C.white}}>{c.avatar}</div>
                <span style={{color:C.green,fontWeight:700}}>{c.name} notified ✓</span>
              </div>
            ))}
          </div>
          <button onClick={onClose} style={{
            marginTop:32,padding:"14px 40px",borderRadius:16,
            background:C.navyLt,border:`1px solid ${C.border}`,
            color:C.white,fontSize:14,fontWeight:700,cursor:"pointer",
          }}>I'm safe now</button>
        </>
      ) : (
        <>
          <div style={{
            width:160,height:160,borderRadius:99,
            background:`linear-gradient(135deg,${C.red},${C.redDim})`,
            display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
            boxShadow:`0 0 0 16px ${C.red}22, 0 0 0 32px ${C.red}11`,
            animation:"pulse 1s infinite",
          }}>
            <span style={{color:C.white,fontSize:60,fontWeight:900,lineHeight:1}}>{countdown}</span>
            <span style={{color:"rgba(255,255,255,0.7)",fontSize:13,fontWeight:700}}>SOS</span>
          </div>
          <p style={{color:C.greyLt,textAlign:"center",margin:"32px 0 12px",fontSize:16,
            fontWeight:700}}>Sending emergency alert…</p>
          <p style={{color:C.grey,textAlign:"center",fontSize:13}}>
            Cancel if this was accidental
          </p>
          <button onClick={onClose} style={{
            marginTop:24,padding:"14px 40px",borderRadius:16,
            background:C.navyLt,border:`1px solid ${C.border}`,
            color:C.white,fontSize:14,fontWeight:700,cursor:"pointer",
          }}>Cancel</button>
        </>
      )}
    </div>
  );
}

// ── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("splash");
  const [sos, setSOS] = useState(false);

  const screens = {
    splash:   <SplashScreen onDone={()=>setScreen("login")}/>,
    login:    <LoginScreen setScreen={setScreen}/>,
    home:     <HomeScreen setScreen={setScreen} setSOS={setSOS}/>,
    routes:   <RoutesScreen setScreen={setScreen} setSOS={setSOS}/>,
    tracking: <TrackingScreen setScreen={setScreen} setSOS={setSOS}/>,
    alerts:   <AlertsScreen setScreen={setScreen} setSOS={setSOS}/>,
    profile:  <ProfileScreen setScreen={setScreen} setSOS={setSOS}/>,
  };

  return (
    <div style={{
      width:"100%", minHeight:"100vh",
      display:"flex", justifyContent:"center",
      background:"#020810",
      fontFamily:"'SF Pro Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
    }}>
      <div style={{
        width:"100%", maxWidth:430,
        minHeight:"100vh",
        background:C.navy,
        position:"relative",
        overflow:"hidden",
        display:"flex",flexDirection:"column",
      }}>
        {screens[screen]}
        {sos && <SOSOverlay onClose={()=>setSOS(false)}/>}
      </div>
    </div>
  );
}
