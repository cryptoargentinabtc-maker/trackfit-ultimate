import { useState, useEffect, useRef, useCallback } from "react";

/* ─── INJECT STYLES ──────────────────────────────────────── */
const boot = () => {
  if (document.getElementById("tfU")) return;
  const s = document.createElement("style");
  s.id = "tfU";
  s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@400;500&family=Inter:wght@400;500;600;700;800&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
    @keyframes up   {from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
    @keyframes pop  {0%{transform:scale(.86);opacity:0}65%{transform:scale(1.05)}100%{transform:scale(1);opacity:1}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.2}}
    @keyframes spin {from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    .up {animation:up  .32s cubic-bezier(.22,1,.36,1) both;}
    .pop{animation:pop .38s cubic-bezier(.22,1,.36,1) both;}
    .tap:active{opacity:.6;transform:scale(.97);}
    input,textarea,button,select{font-family:'Inter',sans-serif;}
    input[type=number]::-webkit-inner-spin-button{opacity:.3;}
    ::-webkit-scrollbar{width:2px;}
    ::-webkit-scrollbar-thumb{background:#252525;border-radius:2px;}
  `;
  document.head.appendChild(s);
};

/* ─── THEME ──────────────────────────────────────────────── */
const T = {
  bg:"#070709", surf:"#0d0d12", card:"#111118", cardB:"#16161f",
  border:"#1c1c28", borderB:"#28283a",
  acc:"#B8FF00", accD:"#B8FF0012",
  red:"#FF3355", blue:"#3B82F6", green:"#00E676",
  orange:"#FF6B00", purple:"#A855F7", cyan:"#06B6D4",
  gold:"#F59E0B", pink:"#EC4899",
  text:"#EFEFFF", muted:"#444458", dim:"#161620",
};

/* ─── UTILS ──────────────────────────────────────────────── */
const uid  = () => Math.random().toString(36).slice(2,10);
const td   = () => new Date().toISOString().split("T")[0];
const fmtD = d => { try{const[y,m,dd]=d.split("-");return`${dd}/${m}`;}catch{return d;} };
const fmtFull = d => { try{const[y,m,dd]=d.split("-");return`${dd}/${m}/${y.slice(2)}`;}catch{return d;} };
const calc1RM = (w,r) => r===1 ? w : Math.round(w*(1+r/30));

/* ─── MINI UI ────────────────────────────────────────────── */
const BB = ({c,s=18,ls="0.04em",children,style={}}) =>
  <span style={{fontFamily:"'Bebas Neue'",fontSize:s,color:c||T.text,letterSpacing:ls,...style}}>{children}</span>;
const MM = ({c,s=10,bold=false,children}) =>
  <span style={{fontFamily:"'DM Mono',monospace",fontSize:s,color:c||T.muted,fontWeight:bold?"600":"400",letterSpacing:"0.04em"}}>{children}</span>;
const Chip = ({c=T.acc,tiny=false,children}) =>
  <span style={{background:c+"18",color:c,border:`1px solid ${c}28`,borderRadius:5,padding:tiny?"1px 6px":"3px 10px",fontSize:tiny?9:10,fontWeight:700,letterSpacing:"0.05em",whiteSpace:"nowrap",fontFamily:"'DM Mono',monospace"}}>{children}</span>;
const Row = ({children,g=0,j="flex-start",a="center",wrap=false,style={}}) =>
  <div style={{display:"flex",alignItems:a,justifyContent:j,gap:g,flexWrap:wrap?"wrap":"nowrap",...style}}>{children}</div>;
const HR = ({ml=0,c=T.border}) => <div style={{height:1,background:c,marginLeft:ml}}/>;
const INP = (extra={}) => ({background:T.card,border:`1px solid ${T.borderB}`,borderRadius:10,padding:"10px 13px",color:T.text,fontSize:14,outline:"none",width:"100%",...extra});

/* ─── SVG LINE CHART ─────────────────────────────────────── */
function LineChart({data=[],color=T.acc,unit="kg",height=120,showDots=true,label=""}){
  if(data.length<2) return(
    <div style={{height,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:6}}>
      <MM s={11} c={T.muted}>Necesitás al menos 2 registros para ver el gráfico</MM>
      <MM s={10} c={T.borderB}>Registrá tu próxima sesión para empezar</MM>
    </div>
  );
  const vals = data.map(d=>d.val);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const range= maxV-minV||1;
  const W=320, H=height-24;
  const px=(i)=>i*(W/(data.length-1));
  const py=(v)=>H-8-((v-minV)/range)*(H-20);
  const pts=data.map((d,i)=>({x:px(i),y:py(d.val),val:d.val,date:d.date}));
  const path="M"+pts.map(p=>`${p.x},${p.y}`).join(" L");
  // smooth path using cubic bezier
  const smoothPath=pts.reduce((acc,p,i)=>{
    if(i===0) return `M${p.x},${p.y}`;
    const prev=pts[i-1];
    const cpx=(prev.x+p.x)/2;
    return acc+` C${cpx},${prev.y} ${cpx},${p.y} ${p.x},${p.y}`;
  },"");
  const areaPath=smoothPath+` L${pts[pts.length-1].x},${H} L${pts[0].x},${H} Z`;
  const gradId=`lg${Math.random().toString(36).slice(2,6)}`;
  const lastPt=pts[pts.length-1];
  const maxPt=pts.reduce((a,p)=>p.val>a.val?p:a,pts[0]);
  return(
    <div style={{position:"relative"}}>
      {label&&<div style={{marginBottom:6}}><MM s={10} c={color}>{label}</MM></div>}
      <svg width="100%" viewBox={`0 0 ${W} ${H+8}`} style={{overflow:"visible"}}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18"/>
            <stop offset="100%" stopColor={color} stopOpacity="0"/>
          </linearGradient>
        </defs>
        {/* Grid lines */}
        {[0,.25,.5,.75,1].map((f,i)=>(
          <line key={i} x1={0} y1={py(minV+range*f)} x2={W} y2={py(minV+range*f)}
            stroke={T.border} strokeWidth="1" strokeDasharray="4 4"/>
        ))}
        {/* Area fill */}
        <path d={areaPath} fill={`url(#${gradId})`}/>
        {/* Line */}
        <path d={smoothPath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round"
          style={{filter:`drop-shadow(0 0 6px ${color}66)`}}/>
        {/* PR dot */}
        <circle cx={maxPt.x} cy={maxPt.y} r="6" fill={T.gold} stroke={T.bg} strokeWidth="2"
          style={{filter:`drop-shadow(0 0 8px ${T.gold})`}}/>
        {/* Last dot */}
        {showDots&&pts.map((p,i)=>(
          <circle key={i} cx={p.x} cy={p.y} r={i===pts.length-1?5:3}
            fill={i===pts.length-1?color:T.bg} stroke={color} strokeWidth={i===pts.length-1?2:1.5}/>
        ))}
        {/* PR label */}
        <text x={maxPt.x} y={maxPt.y-12} textAnchor="middle"
          fill={T.gold} fontSize="10" fontFamily="'DM Mono',monospace" fontWeight="600">
          PR {maxPt.val}{unit}
        </text>
        {/* Last value */}
        <text x={lastPt.x} y={lastPt.y+(lastPt.y<20?16:-10)} textAnchor="middle"
          fill={color} fontSize="10" fontFamily="'DM Mono',monospace" fontWeight="600">
          {lastPt.val}{unit}
        </text>
      </svg>
      {/* X axis labels */}
      <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
        {data.slice(0,1).map(d=><MM key="f" s={8}>{fmtD(d.date)}</MM>)}
        {data.length>2&&<MM s={8}>{fmtD(data[Math.floor(data.length/2)].date)}</MM>}
        {data.slice(-1).map(d=><MM key="l" s={8}>{fmtD(d.date)}</MM>)}
      </div>
    </div>
  );
}

/* ─── MULTI-BAR CHART ────────────────────────────────────── */
function BarChart({days,maxVal,today}){
  return(
    <div style={{display:"flex",gap:6,alignItems:"flex-end",height:80}}>
      {days.map((d,i)=>{
        const h=d.vol>0?Math.max(8,(d.vol/maxVal)*68):3;
        const isT=d.key===today;
        return(
          <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
            {d.vol>0&&<MM s={8} c={isT?T.acc:T.muted}>{d.vol>999?`${(d.vol/1000).toFixed(1)}k`:d.vol}</MM>}
            <div style={{width:"100%",height:h,borderRadius:5,
              background:isT?T.acc:T.acc+"55",
              boxShadow:isT?`0 0 12px ${T.acc}55`:"none",
              transition:`height .7s ease ${i*50}ms`}}/>
            <MM s={9} c={isT?T.acc:T.muted}>{d.label}</MM>
          </div>
        );
      })}
    </div>
  );
}

/* ─── EXERCISE DATA ──────────────────────────────────────── */
const LIFT_META = {
  squat:    {name:"Sentadilla con barra", unit:"kg",  icon:"🏋️", cat:"inferior", desc:"Excéntrico 3s → explosivo arriba. Rodillas sobre punteras."},
  rdl:      {name:"Peso Muerto Rumano",   unit:"kg",  icon:"💪", cat:"inferior", desc:"Isquios tensos. Espalda neutra. Técnica > peso."},
  bulg:     {name:"Búlgara con Salto",    unit:"kg",  icon:"🦵", cat:"inferior", desc:"Sin peso o mancuernas leves. Empujá el piso, salí disparado."},
  hipthrust:{name:"Hip Thrust",           unit:"kg",  icon:"🍑", cat:"inferior", desc:"Contracción máxima arriba. Single-leg cuando domines."},
  boxjump:  {name:"Box Jumps",            unit:"cm",  icon:"📦", cat:"inferior", desc:"Unidad: ALTURA DEL CAJÓN en cm. Ej: 50cm = cajón de 50cm. Aterrizá suave, rodillas alineadas. Subí la altura cuando las reps sean fáciles."},
  legpress: {name:"Prensa de Piernas",    unit:"kg",  icon:"🦿", cat:"inferior", desc:"Rango completo. No bloquees rodillas arriba."},
  bench:    {name:"Press Banca",          unit:"kg",  icon:"🔱", cat:"superior", desc:"Baja controlado 3s → sube explosivo. Escápulas apretadas."},
  ohp:      {name:"Press Militar",        unit:"kg",  icon:"🙌", cat:"superior", desc:"Core apretado. No arquees la espalda."},
  pushpress:{name:"Push Press",           unit:"kg",  icon:"⚡", cat:"superior", desc:"65-75% del press. Explosión desde piernas → bloqueo arriba."},
  row:      {name:"Remo Pendlay",         unit:"kg",  icon:"🔄", cat:"superior", desc:"Explosivo desde el piso. Espalda paralela."},
  pullup:   {name:"Dominadas",            unit:"kg",  icon:"🦍", cat:"superior", desc:"0kg = peso corporal. Rango completo siempre."},
  curl:     {name:"Curl Martillo",        unit:"kg",  icon:"💪", cat:"superior", desc:"Control total. No balancees el torso."},
  tricep:   {name:"Press Francés",        unit:"kg",  icon:"🦾", cat:"superior", desc:"Codo quieto, rango completo."},
  facepull: {name:"Face Pull con banda",  unit:"kg",  icon:"😤", cat:"superior", desc:"Codos altos. Salud del manguito rotador."},
  slam:     {name:"Slam Ball Slam",       unit:"kg",  icon:"💥", cat:"potencia", desc:"Peso de la pelota. Máxima velocidad."},
  sprint:   {name:"Sprint / Caminadora", unit:"min", icon:"⚡", cat:"cardio",   desc:"Duración en minutos. Zona 3: 75-85% FC máx."},
  run:      {name:"Carrera Zona 2",       unit:"min", icon:"🏃", cat:"cardio",   desc:"Duración. 65-75% FC máx = 124-143 ppm."},
  plank:    {name:"Plancha",             unit:"s",   icon:"⬜", cat:"core",     desc:"Duración en segundos. Core apretado."},
  jump:     {name:"Salto Vertical",      unit:"cm",  icon:"🚀", cat:"inferior", desc:"Altura del salto en cm."},
};

/* ─── SUPPLEMENT DATA ────────────────────────────────────── */
const SUPPS=[
  {id:"creatine",name:"Creatina",dose:"5g",icon:"⚗️",color:T.blue,timing:"Desayuno — todos los días sin excepción"},
  {id:"omega3",  name:"Omega 3", dose:"2-3g",icon:"🐟",color:T.cyan, timing:"Con el desayuno o almuerzo (con comida grasa)"},
  {id:"protein", name:"Proteína",dose:"25-30g",icon:"🥛",color:T.purple,timing:"Dentro de 40 min post-entreno",optional:true},
];

/* ─── DEFAULT WEEK (TITO) ────────────────────────────────── */
const mkEx=(o)=>({id:uid(),trackable:false,xfer:false,link:"",focus:"",liftKey:"",...o});
const DEFAULT_WEEK=[
  {id:"lun",day:"LUN",label:"TREN INFERIOR",icon:"🦵",color:T.acc,goal:"Fuerza + Explosividad",duration:"55-65 min",
   why:"Lunes con el cuerpo descansado = el mejor día para el tren inferior pesado.",
   coachNote:"No vayas al fallo absoluto — mañana es tren superior.",
   nutrition:{pre:"Avena + banana 30-60 min antes. Creatina.",post:"Batido proteína + carbohidratos dentro de 40 min."},
   exercises:[
    mkEx({name:"Movilidad cadera",sets:"",reps:"10 c/lado",rest:"",phase:"CALENTAMIENTO",phaseColor:T.cyan,tip:"Círculos completos. Abrí la cadera antes de cargar."}),
    mkEx({name:"Sentadilla sin peso",sets:"2",reps:"10",rest:"",phase:"CALENTAMIENTO",phaseColor:T.cyan,tip:"Bajá lento, subí rápido. Activación del patrón."}),
    mkEx({name:"Sentadilla con barra",sets:"4",reps:"6-8",rest:"90s",phase:"A — FUERZA BASE",phaseColor:T.red,tip:"Excéntrico 3s → explosivo. Última rep que cueste pero no falle.",xfer:true,trackable:true,liftKey:"squat",focus:"Fuerza máxima + primer paso"}),
    mkEx({name:"Peso Muerto Rumano",sets:"4",reps:"8-10",rest:"90s",phase:"A — FUERZA BASE",phaseColor:T.red,tip:"Isquios tensos todo el rango. Sentís el tirón antes de doblar rodilla.",trackable:true,liftKey:"rdl",focus:"Isquios + lumbar"}),
    mkEx({name:"Box Jumps",sets:"4",reps:"8",rest:"90s",phase:"B — EXPLOSIVIDAD",phaseColor:T.orange,tip:"Registrá la ALTURA DEL CAJÓN en cm. Empezá en 40-50cm. Subí de a 5cm cuando las 8 reps sean fáciles. Aterrizaje suave — rodillas alineadas.",xfer:true,trackable:true,liftKey:"boxjump",focus:"Explosividad + primer paso"}),
    mkEx({name:"Búlgara con Salto",sets:"3",reps:"6 c/pierna",rest:"60s",phase:"B — EXPLOSIVIDAD",phaseColor:T.orange,tip:"Sin peso o mancuernas leves. Empujá el piso y salí disparado. Aterrizaje controlado.",xfer:true,trackable:true,liftKey:"bulg",focus:"Cambio dirección + 1er paso"}),
    mkEx({name:"Hip Thrust single-leg",sets:"3",reps:"10 c/pierna",rest:"60s",phase:"B — EXPLOSIVIDAD",phaseColor:T.orange,tip:"Empuje rápido arriba. Contracción máxima. Replica el golpeo y el sprint.",xfer:true,trackable:true,liftKey:"hipthrust",focus:"Potencia remate + sprint"}),
    mkEx({name:"Plancha frontal",sets:"3",reps:"50s",rest:"",phase:"C — CORE",phaseColor:T.purple,tip:"Core apretado. No hundas las caderas.",trackable:true,liftKey:"plank"}),
    mkEx({name:"Dead bug con banda",sets:"3",reps:"10 c/lado",rest:"",phase:"C — CORE",phaseColor:T.purple,tip:"Espalda baja pegada al suelo siempre.",xfer:true}),
    mkEx({name:"Plancha toque hombros",sets:"3",reps:"10 c/lado",rest:"90s",phase:"C — CORE",phaseColor:T.purple,tip:"Cadera quieta. Replica estabilidad en disputas.",xfer:true}),
    mkEx({name:"Estiramiento psoas",sets:"",reps:"60s c/lado",rest:"",phase:"VUELTA A LA CALMA",phaseColor:T.green,tip:"OBLIGATORIO. El psoas trabaja mucho en sentadilla."}),
    mkEx({name:"Estiramiento piriforme",sets:"",reps:"60s c/lado",rest:"",phase:"VUELTA A LA CALMA",phaseColor:T.green,tip:"Siempre después de día de piernas."}),
  ]},
  {id:"mar",day:"MAR",label:"TREN SUPERIOR",icon:"💪",color:T.purple,goal:"Potencia + Fuerza",duration:"60-70 min",
   why:"Tren superior mientras el inferior recupera. Push Press es el ejercicio más importante del día.",
   coachNote:"Mañana es motor aeróbico. No lo salteés — ahí se construye el motor del min 15-25.",
   nutrition:{pre:"Tostadas + mantequilla de maní + café. Creatina.",post:"Batido proteína + carbohidratos."},
   exercises:[
    mkEx({name:"Band pull-apart",sets:"2",reps:"20",rest:"",phase:"CALENTAMIENTO",phaseColor:T.cyan,tip:"Escápulas atrás. Activa posterior del hombro."}),
    mkEx({name:"Flexiones explosivas rodillas",sets:"2",reps:"8",rest:"",phase:"CALENTAMIENTO",phaseColor:T.cyan,tip:"Despegá las manos del piso."}),
    mkEx({name:"Push Press",sets:"5",reps:"4-5",rest:"2-3min",phase:"A — POTENCIA",phaseColor:T.red,tip:"65-75% de tu máximo. Doblá rodillas → explosión desde piernas → bloqueo arriba.",xfer:true,trackable:true,liftKey:"pushpress",focus:"Potencia + ganar posición"}),
    mkEx({name:"Slam Ball Slam",sets:"4",reps:"8",rest:"90s",phase:"A — POTENCIA",phaseColor:T.red,tip:"Máxima explosividad. Velocidad > peso. Variantes: overhead, rotacional.",xfer:true,trackable:true,liftKey:"slam",focus:"Desmarque explosivo"}),
    mkEx({name:"Press Banca",sets:"4",reps:"6-8",rest:"2min",phase:"B — FUERZA",phaseColor:T.blue,tip:"75-85% de tu máximo. Bajar controlado 3s → subir explosivo.",trackable:true,liftKey:"bench",focus:"Fuerza de empuje base"}),
    mkEx({name:"Remo Pendlay",sets:"4",reps:"6-8",rest:"2min",phase:"B — FUERZA",phaseColor:T.blue,tip:"Explosivo desde el piso. 70-80% del máximo.",xfer:true,trackable:true,liftKey:"row",focus:"Balance muscular"}),
    mkEx({name:"Dominadas",sets:"4",reps:"6-8",rest:"2min",phase:"B — FUERZA",phaseColor:T.blue,tip:"0kg = peso corporal. Agregá peso cuando +10 reps sean fáciles.",trackable:true,liftKey:"pullup"}),
    mkEx({name:"Face Pull con banda",sets:"3",reps:"15-20",rest:"45s",phase:"C — ACCESORIOS",phaseColor:T.orange,tip:"Codos altos. Salud del manguito rotador."}),
    mkEx({name:"Curl Martillo",sets:"3",reps:"12",rest:"",phase:"C — ACCESORIOS",phaseColor:T.orange,tip:"Control total. No balancees.",trackable:true,liftKey:"curl"}),
    mkEx({name:"Pallof Press",sets:"3",reps:"10 c/lado",rest:"",phase:"CORE ROTACIONAL",phaseColor:T.purple,tip:"Anti-rotación pura.",xfer:true}),
    mkEx({name:"Russian Twist con peso",sets:"3",reps:"20 total",rest:"",phase:"CORE ROTACIONAL",phaseColor:T.purple,tip:"Giro explosivo. Replica el remate.",xfer:true}),
    mkEx({name:"Woodchop con banda",sets:"3",reps:"12 c/lado",rest:"60s",phase:"CORE ROTACIONAL",phaseColor:T.purple,tip:"Patrón diagonal = lo que hacés al patear.",xfer:true}),
    mkEx({name:"Estiramiento pectoral",sets:"",reps:"45s c/lado",rest:"",phase:"VUELTA A LA CALMA",phaseColor:T.green,tip:""}),
    mkEx({name:"Foam rolling espalda",sets:"",reps:"90s",rest:"",phase:"VUELTA A LA CALMA",phaseColor:T.green,tip:""}),
  ]},
  {id:"mie",day:"MIE",label:"MOTOR + CARDIO",icon:"🧠",color:T.cyan,goal:"Motor Aeróbico + Técnica",duration:"50-60 min",
   why:"ACÁ SE CONSTRUYE EL MOTOR DEL MIN 15-25. Sin este día el partido se cae en el segundo tiempo.",
   coachNote:"El día más subestimado. El Zona 2 es lo que te diferencia cuando el partido está 0-0 minuto 20.",
   nutrition:{pre:"Fruta + agua. Sin comida pesada antes del cardio.",post:"Proteína moderada + carbohidratos."},
   exercises:[
    mkEx({name:"Carrera Zona 2",sets:"1",reps:"20 min",rest:"",phase:"ZONA 2 — MOTOR BASE",phaseColor:T.acc,tip:"65-75% FC máx = 124-143 ppm. Podés hablar pero no cantar. Acá se construye el motor del min 15-25.",xfer:true,trackable:true,liftKey:"run",focus:"Resistencia final partido"}),
    mkEx({name:"Caminadora Zona 3 — Tempo",sets:"1",reps:"10 min",rest:"",phase:"ZONA 3 — TEMPO",phaseColor:T.orange,tip:"75-85% FC máx = 143-162 ppm. Entrena la transición exacta que necesitás después del minuto 15.",xfer:true,trackable:true,liftKey:"sprint",focus:"Min 15-25 del partido"}),
    mkEx({name:"Agility ladder — variantes",sets:"4",reps:"10m c/variante",rest:"",phase:"COORDINACIÓN INDIVIDUAL",phaseColor:T.blue,tip:"2 pies, 1 pie, lateral. Precisión del movimiento, no velocidad máxima.",xfer:true}),
    mkEx({name:"Recepción + cambio dirección",sets:"5",reps:"5 c/lado",rest:"",phase:"COORDINACIÓN INDIVIDUAL",phaseColor:T.blue,tip:"Contra la pared. Recibí y cambiá en 1 toque.",xfer:true}),
    mkEx({name:"Conducción con conos — slalom",sets:"4",reps:"30s",rest:"15s",phase:"COORDINACIÓN INDIVIDUAL",phaseColor:T.blue,tip:"Curvas cerradas. Interior/exterior del pie. Acelerá en la salida.",xfer:true}),
    mkEx({name:"Sprints con cambio dirección",sets:"6",reps:"20m",rest:"30s",phase:"COORDINACIÓN INDIVIDUAL",phaseColor:T.blue,tip:"Sprint 10m → cambio → sprint 10m. Simula recuperación en partido.",xfer:true}),
    mkEx({name:"Estiramiento psoas",sets:"",reps:"60s c/lado",rest:"",phase:"VUELTA A LA CALMA",phaseColor:T.green,tip:"OBLIGATORIO después del cardio."}),
    mkEx({name:"Respiración diafragmática",sets:"",reps:"3 min",rest:"",phase:"VUELTA A LA CALMA",phaseColor:T.green,tip:"4s inhalar, 6s exhalar. Parasimpático activo."}),
  ]},
  {id:"jue",day:"JUE",label:"JUEGO MIXTO",icon:"⚽",color:T.blue,goal:"Técnica + Recuperación",duration:"60-70 min",
   why:"Juego mixto con menor demanda. Enfocate en posicionamiento y visión. Conservá energía para el viernes.",
   coachNote:"Si sentís el cuerpo pesado, jugá al 70%. El sábado es lo que importa.",
   nutrition:{pre:"500ml agua 2h antes. Algo liviano 1h antes.",post:"CENA: arroz/pasta + pollo. Cargá glucógeno para el viernes."},
   exercises:[
    mkEx({name:"Trote progresivo",sets:"",reps:"5 min",rest:"",phase:"PRE-JUEGO",phaseColor:T.blue,tip:"40% → 60% → 75% gradualmente."}),
    mkEx({name:"Movilidad dinámica",sets:"",reps:"5 min",rest:"",phase:"PRE-JUEGO",phaseColor:T.blue,tip:"Psoas, tobillo, isquios."}),
    mkEx({name:"Partido mixto hombres/mujeres",sets:"",reps:"2×20 min",rest:"",phase:"JUEGO MIXTO",phaseColor:T.blue,tip:"MENOS intensidad que viernes y sábado. Posicionamiento, visión, toque. No al 100%."}),
    mkEx({name:"Estiramiento psoas",sets:"",reps:"60s c/lado",rest:"",phase:"POST-JUEGO",phaseColor:T.green,tip:"CRÍTICO para llegar bien el viernes."}),
    mkEx({name:"Estiramiento piriforme",sets:"",reps:"60s c/lado",rest:"",phase:"POST-JUEGO",phaseColor:T.green,tip:""}),
  ]},
  {id:"vie",day:"VIE",label:"FÚTBOL 5",icon:"🔥",color:T.orange,goal:"Alta Intensidad + Preparación",duration:"70-80 min",
   why:"Puro changos — alta exigencia real. Ensayo general del sábado. Jugá fuerte pero inteligente.",
   coachNote:"NOCHE DEL VIERNES: pasta o arroz con pollo. 8 horas de sueño. Vale tanto como el entrenamiento.",
   nutrition:{pre:"2-3h antes: arroz + pollo. 30 min: banana + agua.",post:"Agua + electrolitos inmediato. Cena: carbos + proteína. DORMÍ 8H."},
   exercises:[
    mkEx({name:"Trote progresivo",sets:"",reps:"4 min",rest:"",phase:"CALENTAMIENTO PRE-PARTIDO",phaseColor:T.orange,tip:"40% → 60% → 75%"}),
    mkEx({name:"Sprints progresivos 20m",sets:"4",reps:"1",rest:"30s",phase:"CALENTAMIENTO PRE-PARTIDO",phaseColor:T.orange,tip:"50% → 70% → 85% → 95%. ACÁ CRUZÁS EL PRIMER AHOGO.",xfer:true,focus:"Cruzar el primer ahogo"}),
    mkEx({name:"Partido Fútbol 5",sets:"",reps:"50 min",rest:"",phase:"FÚTBOL 5",phaseColor:T.orange,tip:"Mediocampista: presión alta primeros 10 min. Marcá el ritmo. Después gestioná el esfuerzo.",xfer:true}),
    mkEx({name:"Estiramiento psoas",sets:"",reps:"90s c/lado",rest:"",phase:"POST-PARTIDO",phaseColor:T.green,tip:"CRÍTICO. Mañana es el campeonato."}),
    mkEx({name:"Foam rolling cuádriceps",sets:"",reps:"2 min",rest:"",phase:"POST-PARTIDO",phaseColor:T.green,tip:""}),
  ]},
  {id:"sab",day:"SAB",label:"CAMPEONATO",icon:"🏆",color:T.acc,goal:"Rendimiento Máximo",duration:"20 min pre + partido",
   why:"Toda la semana se construyó para este momento. 25 min cada tiempo.",
   coachNote:"Confiá en el trabajo. Toda la semana estuvo bien hecha.",
   nutrition:{pre:"3h antes: arroz + proteína. 45 min: banana + café opcional.",post:"Inmediato: fruta + isotónica. 2h: comida completa."},
   exercises:[
    mkEx({name:"Trote suave progresivo",sets:"",reps:"5 min",rest:"",phase:"CALENTAMIENTO 20 MIN",phaseColor:T.acc,tip:"Empezá al 50%, llegá al 75%."}),
    mkEx({name:"Movilidad dinámica cadera",sets:"",reps:"3 min",rest:"",phase:"CALENTAMIENTO 20 MIN",phaseColor:T.acc,tip:"Psoas, piriforme."}),
    mkEx({name:"Sprints progresivos 20m",sets:"4",reps:"50→70→85→95%",rest:"30s",phase:"CALENTAMIENTO 20 MIN",phaseColor:T.acc,tip:"ACÁ CRUZÁS EL PRIMER AHOGO antes del pitazo.",xfer:true,focus:"El secreto del partido"}),
    mkEx({name:"PRIMER TIEMPO",sets:"",reps:"25 min",rest:"",phase:"PARTIDO",phaseColor:T.acc,tip:"Presión alta primeros 5 min. Marcá el ritmo. Del min 15, el Zona 2 del miércoles entra en acción.",xfer:true}),
    mkEx({name:"Hidratación medio tiempo",sets:"",reps:"300-500ml",rest:"",phase:"MEDIO TIEMPO",phaseColor:T.muted,tip:"Con electrolitos si tenés."}),
    mkEx({name:"SEGUNDO TIEMPO",sets:"",reps:"25 min",rest:"",phase:"PARTIDO",phaseColor:T.red,tip:"ACÁ SE NOTA EL TRABAJO. Zona 2 te sostiene. Búlgara del lunes te da explosión tardía. El rival se cansa — vos no.",xfer:true,focus:"Diferencia física min 40+"}),
    mkEx({name:"Estiramiento psoas profundo",sets:"",reps:"90s c/lado",rest:"",phase:"POST-PARTIDO",phaseColor:T.green,tip:"Más profundo que siempre."}),
    mkEx({name:"Foam rolling piernas",sets:"",reps:"5 min",rest:"",phase:"POST-PARTIDO",phaseColor:T.green,tip:""}),
  ]},
  {id:"dom",day:"DOM",label:"RECUPERACIÓN",icon:"🧘",color:T.green,goal:"Recuperación Activa",duration:"30-40 min",
   why:"El domingo es tan importante como el lunes. La adaptación pasa en el descanso.",
   coachNote:"Sin cargas. Sin esfuerzo. No te trasnoches — el sueño del domingo es oro.",
   nutrition:{pre:"2-3 litros de agua durante el día.",post:"Proteína moderada. Colágeno (caldos) para las articulaciones."},
   exercises:[
    mkEx({name:"Estiramiento psoas profundo",sets:"",reps:"90s c/lado",rest:"",phase:"RECUPERACIÓN ACTIVA",phaseColor:T.green,tip:"Prioridad #1 post-semana de fútbol."}),
    mkEx({name:"Estiramiento piriforme",sets:"",reps:"90s c/lado",rest:"",phase:"RECUPERACIÓN ACTIVA",phaseColor:T.green,tip:""}),
    mkEx({name:"Hip flexor lunge profundo",sets:"",reps:"60s c/lado",rest:"",phase:"RECUPERACIÓN ACTIVA",phaseColor:T.green,tip:""}),
    mkEx({name:"Foam rolling piernas",sets:"",reps:"10 min",rest:"",phase:"RECUPERACIÓN ACTIVA",phaseColor:T.green,tip:"Cuádriceps, isquios, gemelos, IT band."}),
    mkEx({name:"Movilidad cadera CARs",sets:"",reps:"10 c/lado",rest:"",phase:"RECUPERACIÓN ACTIVA",phaseColor:T.green,tip:"Rango completo activo. Lubrica la articulación."}),
    mkEx({name:"Respiración diafragmática",sets:"",reps:"5 min",rest:"",phase:"RECUPERACIÓN ACTIVA",phaseColor:T.green,tip:"4s inhalar, 6s exhalar. Recuperación hormonal real."}),
  ]},
];

const EMPTY_WEEK=["LUN","MAR","MIE","JUE","VIE","SAB","DOM"].map((day,i)=>({
  id:day.toLowerCase(),day,label:day,icon:"📅",
  color:[T.acc,T.purple,T.cyan,T.blue,T.orange,T.acc,T.green][i],
  goal:"Sin configurar",duration:"—",
  why:"Tocá ✏️ EDITAR para personalizar este día.",
  coachNote:"",nutrition:{pre:"",post:""},exercises:[],
}));

/* ─── REST TIMER ─────────────────────────────────────────── */
function RestTimer({seconds=90,onClose}){
  const[sec,setSec]=useState(seconds);
  const[run,setRun]=useState(true);
  const ref=useRef();
  useEffect(()=>{
    if(!run){clearInterval(ref.current);return;}
    ref.current=setInterval(()=>setSec(s=>{if(s<=1){clearInterval(ref.current);setRun(false);return 0;}return s-1;}),1000);
    return()=>clearInterval(ref.current);
  },[run]);
  const r=48,circ=2*Math.PI*r,pct=sec/seconds;
  const col=sec>seconds*.5?T.green:sec>seconds*.25?T.acc:T.red;
  const m=Math.floor(sec/60),ss=sec%60;
  return(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"#000000ee",zIndex:700,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div onClick={e=>e.stopPropagation()} className="pop"
        style={{background:T.surf,border:`1px solid ${T.borderB}`,borderRadius:28,padding:"40px 56px",textAlign:"center",minWidth:270}}>
        <BB c={T.muted} s={11} ls="0.22em">DESCANSO</BB>
        <div style={{position:"relative",width:140,height:140,margin:"20px auto 26px"}}>
          <svg width={140} height={140} style={{transform:"rotate(-90deg)"}}>
            <circle cx={70} cy={70} r={r} fill="none" stroke={T.dim} strokeWidth={7}/>
            <circle cx={70} cy={70} r={r} fill="none" stroke={col} strokeWidth={7}
              strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} strokeLinecap="round"
              style={{transition:"stroke-dashoffset .95s linear,stroke .3s",filter:`drop-shadow(0 0 10px ${col})`}}/>
          </svg>
          <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column"}}>
            <BB s={48} c={col}>{m>0?`${m}:${String(ss).padStart(2,"0")}`:sec}</BB>
            <MM s={9}>SEG</MM>
          </div>
        </div>
        <Row g={10} j="center">
          <button onClick={()=>setRun(r=>!r)} style={{background:T.card,border:`1px solid #333`,borderRadius:12,padding:"11px 22px",color:T.text,fontSize:13,fontWeight:600,cursor:"pointer"}}>{run?"⏸":"▶"}</button>
          <button onClick={onClose} style={{background:col+"22",border:`1px solid ${col}`,borderRadius:12,padding:"11px 28px",color:col,fontSize:13,fontWeight:700,cursor:"pointer"}}>LISTO ✓</button>
        </Row>
        {!run&&sec===0&&<div style={{marginTop:14,color:T.acc,fontWeight:700}}>¡Siguiente serie! 💪</div>}
      </div>
    </div>
  );
}

/* ─── LOG MODAL ──────────────────────────────────────────── */
function LogModal({exercise,history,onSave,onClose}){
  const lm=LIFT_META[exercise.liftKey]||{unit:"kg",name:exercise.name};
  const isBoxJump=exercise.liftKey==="boxjump";
  const isTime=["min","s"].includes(lm.unit);
  const prev=history.filter(h=>h.liftKey===exercise.liftKey).sort((a,b)=>b.date.localeCompare(a.date))[0];
  const[sets,setSets]=useState(prev?prev.sets.map(s=>({...s,done:false})):[
    {reps:isBoxJump?8:10,weight:isBoxJump?50:0,done:false},
    {reps:isBoxJump?8:10,weight:isBoxJump?50:0,done:false},
    {reps:isBoxJump?8:10,weight:isBoxJump?50:0,done:false},
    {reps:isBoxJump?8:10,weight:isBoxJump?50:0,done:false},
  ]);
  const[notes,setNotes]=useState("");
  const[done,setDone]=useState(false);
  const[timer,setTimer]=useState(null);
  const upd=(i,f,v)=>setSets(p=>p.map((s,idx)=>idx===i?{...s,[f]:f==="done"?v:Number(v)}:s));
  const maxW=Math.max(...sets.map(s=>s.weight),0);
  const totalV=isBoxJump||isTime?sets.reduce((a,s)=>a+s.reps,0):sets.reduce((a,s)=>a+s.reps*s.weight,0);
  const best1RM=isBoxJump||isTime?null:sets.reduce((b,s)=>Math.max(b,calc1RM(s.weight,s.reps)),0);
  const allDoneCount=sets.filter(s=>s.done).length;

  // progression data
  const allEntries=history.filter(h=>h.liftKey===exercise.liftKey).sort((a,b)=>a.date.localeCompare(b.date));
  const chartData=allEntries.map(e=>({val:Math.max(...e.sets.map(s=>s.weight),0),date:e.date}));

  function save(){
    onSave({id:uid(),liftKey:exercise.liftKey,liftName:exercise.name,unit:lm.unit,
      date:td(),sets:sets.map(s=>({reps:s.reps,weight:s.weight})),notes,
      maxWeight:maxW,totalVolume:totalV});
    setDone(true);
  }

  const inp=INP({textAlign:"center",fontSize:15});

  return(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"#000000e8",zIndex:500,display:"flex",alignItems:"flex-end"}}>
      <div onClick={e=>e.stopPropagation()} style={{background:T.surf,borderRadius:"22px 22px 0 0",padding:"20px 20px 36px",width:"100%",maxWidth:480,margin:"0 auto",maxHeight:"94vh",overflowY:"auto",border:`1px solid ${T.borderB}`}}>
        {done?(
          <div style={{textAlign:"center",padding:"20px 0"}}>
            <div className="pop" style={{width:66,height:66,background:T.green,borderRadius:20,display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,margin:"0 auto 18px"}}>✅</div>
            <BB s={30} c={T.acc}>¡GUARDADO!</BB>
            <div style={{marginTop:14,background:T.card,borderRadius:14,padding:"16px",display:"flex",flexDirection:"column",gap:6}}>
              {sets.map((s,i)=>(
                <Row key={i} j="space-between" style={{padding:"7px 10px",background:T.dim,borderRadius:8}}>
                  <MM s={10}>Serie {i+1}</MM>
                  <MM s={13} c={T.acc} bold>
                    {isBoxJump?`${s.reps} reps — cajón ${s.weight}cm`
                      :isTime?`${s.reps} ${lm.unit}`
                      :`${s.reps} reps × ${s.weight} ${lm.unit}`}
                  </MM>
                </Row>
              ))}
              {isBoxJump&&<div style={{marginTop:8,background:T.orange+"0f",borderRadius:9,padding:"8px 12px",fontSize:12,color:T.orange,lineHeight:1.55}}>📦 Cajón: {maxW}cm · {sets[0]?.reps} reps por serie<br/>Para progresar: cuando las {sets[0]?.reps} reps sean fáciles → subí 5cm la próxima sesión.</div>}
              {!isBoxJump&&!isTime&&<Row j="space-between" style={{marginTop:4}}><MM s={10}>Volumen</MM><MM s={13} c={T.acc} bold>{totalV.toLocaleString()} {lm.unit}</MM></Row>}
              {best1RM>0&&<Row j="space-between"><MM s={10}>1RM estimado</MM><MM s={13} c={T.purple} bold>≈{best1RM} kg</MM></Row>}
            </div>
            <button onClick={onClose} className="tap" style={{marginTop:18,width:"100%",background:T.acc,color:T.bg,border:"none",borderRadius:12,padding:"15px",fontFamily:"'Bebas Neue'",fontSize:20,cursor:"pointer"}}>CERRAR</button>
          </div>
        ):(
          <>
            <Row j="space-between" style={{marginBottom:14}}>
              <div>
                <BB s={18}>{exercise.name}</BB>
                {isBoxJump&&<div style={{marginTop:4}}><Chip c={T.orange} tiny>📦 Altura del cajón en cm</Chip></div>}
              </div>
              <button onClick={onClose} style={{background:"none",border:"none",color:T.muted,fontSize:22,cursor:"pointer"}}>×</button>
            </Row>

            {/* Box jump explainer */}
            {isBoxJump&&(
              <div style={{background:T.orange+"0e",border:`1px solid ${T.orange}28`,borderRadius:12,padding:"12px 14px",marginBottom:14}}>
                <MM s={9} c={T.orange} bold>CÓMO REGISTRAR BOX JUMPS</MM>
                <div style={{fontSize:12,color:T.text,marginTop:5,lineHeight:1.65}}>
                  • <strong>REPS</strong> = cantidad de saltos por serie (ej: 8)<br/>
                  • <strong>ALTURA</strong> = altura del cajón en cm (ej: 50)<br/>
                  • Registrás <em>cuántos saltos</em> hiciste y <em>desde qué altura</em><br/>
                  • Progresión: cuando 8 reps sean fáciles → subí 5cm
                </div>
              </div>
            )}

            {/* Previous session */}
            {prev&&(
              <div style={{background:T.blue+"0e",border:`1px solid ${T.blue}22`,borderRadius:12,padding:"12px 14px",marginBottom:14}}>
                <MM s={9} c={T.blue}>ÚLTIMA SESIÓN — {fmtFull(prev.date)}</MM>
                <Row g={8} style={{marginTop:7,flexWrap:"wrap"}}>
                  {prev.sets.map((s,i)=>(
                    <div key={i} style={{background:T.dim,borderRadius:8,padding:"7px 10px",textAlign:"center",minWidth:52}}>
                      <MM s={9} c={T.muted}>S{i+1}</MM>
                      <div style={{marginTop:2}}>
                        <BB s={16} c={T.blue}>{s.weight}</BB>
                        <MM s={9}>{lm.unit}</MM>
                      </div>
                      <MM s={9}>{s.reps}{isBoxJump?"r":""}</MM>
                    </div>
                  ))}
                </Row>
                {isBoxJump&&prev.maxWeight>0&&(
                  <div style={{marginTop:8,fontSize:11,color:T.acc,fontWeight:600}}>
                    💡 Última altura: {prev.maxWeight}cm — si las reps fueron fáciles, intentá {prev.maxWeight+5}cm hoy
                  </div>
                )}
              </div>
            )}

            {/* Mini progress chart */}
            {chartData.length>=2&&(
              <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"14px",marginBottom:14}}>
                <LineChart data={chartData} color={isBoxJump?T.orange:T.acc} unit={lm.unit} height={100} showDots={false}
                  label={isBoxJump?"PROGRESIÓN ALTURA CAJÓN":"PROGRESIÓN DE PESO"}/>
              </div>
            )}

            {/* Tech tip */}
            {lm.desc&&(
              <div style={{background:T.dim,borderRadius:10,padding:"10px 14px",marginBottom:14}}>
                <MM s={9} c={T.orange}>💡 TÉCNICA</MM>
                <div style={{fontSize:11,color:T.muted,marginTop:4,lineHeight:1.6}}>{lm.desc}</div>
              </div>
            )}

            {/* Series */}
            <Row j="space-between" style={{marginBottom:8}}>
              <BB s={14} c={T.acc} ls="0.08em">SERIES HOY</BB>
              <Row g={8}>
                <MM s={9} c={T.muted}>{allDoneCount}/{sets.length} hechas</MM>
                <button onClick={()=>setSets(p=>[...p,{reps:p[p.length-1]?.reps||10,weight:p[p.length-1]?.weight||0,done:false}])} className="tap"
                  style={{background:T.acc+"18",border:`1px solid ${T.acc}30`,borderRadius:8,padding:"5px 12px",color:T.acc,fontSize:11,fontWeight:700,cursor:"pointer"}}>+ Serie</button>
              </Row>
            </Row>

            {/* Column headers */}
            <div style={{display:"grid",gridTemplateColumns:"28px 38px 1fr 1fr 24px",gap:5,marginBottom:5}}>
              <div/><div/>
              <MM s={9}>{isBoxJump?"SALTOS":"REPS"}</MM>
              <MM s={9}>{isBoxJump?"ALTURA (cm)":isTime?"DURACIÓN":`PESO (${lm.unit})`}</MM>
              <div/>
            </div>

            {sets.map((s,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"28px 38px 1fr 1fr 24px",gap:5,marginBottom:6,alignItems:"center"}}>
                <button onClick={()=>upd(i,"done",!s.done)} className="tap"
                  style={{width:26,height:26,borderRadius:7,background:s.done?T.acc:"transparent",border:`2px solid ${s.done?T.acc:T.borderB}`,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}>
                  {s.done&&<span style={{fontSize:12,color:T.bg,fontWeight:900}}>✓</span>}
                </button>
                <div style={{background:T.card,borderRadius:7,padding:"9px 0",textAlign:"center",border:`1px solid ${s.done?T.acc+"44":T.border}`}}>
                  <MM s={12} c={s.done?T.acc:T.muted} bold>S{i+1}</MM>
                </div>
                <input type="number" value={s.reps||""} onChange={e=>upd(i,"reps",e.target.value)} placeholder={isBoxJump?"8":"10"}
                  style={{...inp,border:`1px solid ${s.done?T.acc+"44":T.borderB}`,fontSize:14}}/>
                <input type="number" value={s.weight||""} onChange={e=>upd(i,"weight",e.target.value)}
                  placeholder={isBoxJump?"50":isTime?"20":"0"} step={isBoxJump?5:2.5}
                  style={{...inp,color:isBoxJump?T.orange:T.acc,fontWeight:700,fontSize:15,border:`1px solid ${s.done?(isBoxJump?T.orange+"44":T.acc+"44"):T.borderB}`}}/>
                <button onClick={()=>sets.length>1&&setSets(p=>p.filter((_,idx)=>idx!==i))}
                  style={{background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:18,lineHeight:1}}>×</button>
              </div>
            ))}

            {/* Live totals */}
            <div style={{background:T.dim,borderRadius:10,padding:"12px 14px",marginTop:4,marginBottom:12}}>
              {isBoxJump?(
                <>
                  <Row j="space-between">
                    <MM s={10}>Altura del cajón</MM>
                    <BB s={22} c={T.orange}>{maxW}<MM s={11} c={T.muted}> cm</MM></BB>
                  </Row>
                  <Row j="space-between" style={{marginTop:5}}>
                    <MM s={10}>Total saltos</MM>
                    <MM s={13} c={T.acc} bold>{sets.reduce((a,s)=>a+s.reps,0)} saltos</MM>
                  </Row>
                  {prev&&<Row j="space-between" style={{marginTop:4}}>
                    <MM s={10}>vs. última vez</MM>
                    <MM s={12} c={maxW>prev.maxWeight?T.green:maxW<prev.maxWeight?T.red:T.muted} bold>
                      {maxW>prev.maxWeight?"↑ ":maxW<prev.maxWeight?"↓ ":"= "}{Math.abs(maxW-prev.maxWeight)}cm
                    </MM>
                  </Row>}
                </>
              ):(
                <>
                  {!isTime&&<>
                    <Row j="space-between">
                      <div><MM s={9}>VOLUMEN</MM><div style={{fontSize:9,color:T.muted}}>series×reps×peso</div></div>
                      <BB s={22} c={T.acc}>{totalV.toLocaleString()}<MM s={11} c={T.muted}> {lm.unit}</MM></BB>
                    </Row>
                    <Row j="space-between" style={{marginTop:6}}>
                      <MM s={10}>Máximo hoy</MM>
                      <BB s={20} c={T.gold}>{maxW}<MM s={11} c={T.muted}> {lm.unit}</MM></BB>
                    </Row>
                  </>}
                  {best1RM>0&&<Row j="space-between" style={{marginTop:5}}>
                    <MM s={10}>1RM estimado (Epley)</MM>
                    <MM s={13} c={T.purple} bold>≈{best1RM} kg</MM>
                  </Row>}
                  {prev&&maxW>0&&<Row j="space-between" style={{marginTop:4}}>
                    <MM s={10}>vs. última vez</MM>
                    <MM s={12} c={maxW>prev.maxWeight?T.green:maxW<prev.maxWeight?T.red:T.muted} bold>
                      {maxW>prev.maxWeight?"↑":maxW<prev.maxWeight?"↓":"="} {Math.abs(maxW-prev.maxWeight)}{lm.unit}
                    </MM>
                  </Row>}
                </>
              )}
            </div>

            {/* Rest timer buttons */}
            <Row g={6} style={{marginBottom:12}}>
              {[60,90,120,180].map(t=>(
                <button key={t} onClick={()=>setTimer(t)} className="tap"
                  style={{flex:1,background:T.card,border:`1px solid ${t===90?T.acc+"44":T.border}`,borderRadius:9,padding:"9px 4px",color:t===90?T.acc:T.muted,fontSize:11,fontWeight:t===90?700:500,cursor:"pointer",textAlign:"center"}}>
                  {t<60?t+"s":t/60+"'"}{t===90&&<div style={{fontSize:8,color:T.acc}}>recom.</div>}
                </button>
              ))}
            </Row>

            <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Notas — RPE, cómo se sintió, ajustes..." rows={2}
              style={{...INP({resize:"none",lineHeight:1.6,fontSize:12}),marginBottom:12}}/>

            <button onClick={save} className="tap"
              style={{width:"100%",background:T.acc,color:T.bg,border:"none",borderRadius:12,padding:"16px",fontFamily:"'Bebas Neue'",fontSize:20,letterSpacing:"0.08em",cursor:"pointer",boxShadow:`0 4px 24px ${T.acc}33`}}>
              💾 GUARDAR
            </button>
          </>
        )}
        {timer!=null&&<RestTimer seconds={timer} onClose={()=>setTimer(null)}/>}
      </div>
    </div>
  );
}

/* ─── EXERCISE EDITOR ────────────────────────────────────── */
function ExEditor({ex,phases,onSave,onClose,onDelete}){
  const[e,setE]=useState({...ex});
  const f=(k,v)=>setE(p=>({...p,[k]:v}));
  return(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"#000000e8",zIndex:500,display:"flex",alignItems:"flex-end"}}>
      <div onClick={ev=>ev.stopPropagation()} className="up" style={{background:T.surf,borderRadius:"22px 22px 0 0",padding:"20px 20px 36px",width:"100%",maxWidth:480,margin:"0 auto",maxHeight:"90vh",overflowY:"auto",border:`1px solid ${T.borderB}`}}>
        <Row j="space-between" style={{marginBottom:16}}>
          <BB s={18} c={T.acc}>EDITAR EJERCICIO</BB>
          <button onClick={onClose} style={{background:"none",border:"none",color:T.muted,fontSize:22,cursor:"pointer"}}>×</button>
        </Row>
        {[["NOMBRE","name","text","Nombre del ejercicio"],["SERIES","sets","text","Ej: 4"],["REPS","reps","text","Ej: 8-10"],["DESCANSO","rest","text","Ej: 90s"],["FASE","phase","text","Ej: A — FUERZA BASE"]].map(([lbl,field,type,ph])=>(
          <div key={field} style={{marginBottom:11}}>
            <MM s={9} c={T.muted}>{lbl}</MM>
            <input type={type} value={e[field]||""} onChange={ev=>f(field,ev.target.value)} placeholder={ph}
              style={{...INP(),marginTop:5}}/>
          </div>
        ))}
        <div style={{marginBottom:11}}>
          <MM s={9} c={T.muted}>NOTA DE TÉCNICA</MM>
          <textarea value={e.tip||""} onChange={ev=>f("tip",ev.target.value)} placeholder="Cómo ejecutarlo correctamente..." rows={3}
            style={{...INP({resize:"none",lineHeight:1.6,fontSize:13}),marginTop:5}}/>
        </div>
        <div style={{marginBottom:14}}>
          <MM s={9} c={T.muted}>LINK DE REFERENCIA (YouTube, etc.)</MM>
          <input value={e.link||""} onChange={ev=>f("link",ev.target.value.trim())} placeholder="https://youtube.com/..."
            style={{...INP({color:T.cyan}),marginTop:5}}/>
          {e.link&&e.link.length>5&&<div style={{marginTop:5,fontSize:11,color:T.cyan,wordBreak:"break-all"}}>🔗 {e.link.slice(0,60)}</div>}
        </div>
        <Row g={16} style={{marginBottom:14,flexWrap:"wrap"}}>
          {[["xfer","⚡ Transferencia fútbol",T.acc],["trackable","📊 Registrar peso/reps",T.blue]].map(([key,label,color])=>(
            <Row key={key} g={8} style={{cursor:"pointer"}} onClick={()=>f(key,!e[key])}>
              <div style={{width:22,height:22,borderRadius:6,background:e[key]?color:"transparent",border:`2px solid ${e[key]?color:T.borderB}`,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}>
                {e[key]&&<span style={{fontSize:11,color:T.bg,fontWeight:900}}>✓</span>}
              </div>
              <MM s={10}>{label}</MM>
            </Row>
          ))}
        </Row>
        {e.trackable&&(
          <div style={{marginBottom:14}}>
            <MM s={9} c={T.muted}>CLAVE DE EJERCICIO (para tracking)</MM>
            <select value={e.liftKey||""} onChange={ev=>f("liftKey",ev.target.value)}
              style={{...INP({appearance:"none"}),marginTop:5}}>
              <option value="">— Sin tracking —</option>
              {Object.entries(LIFT_META).map(([k,m])=>(
                <option key={k} value={k}>{m.icon} {m.name} ({m.unit})</option>
              ))}
            </select>
            {e.liftKey==="boxjump"&&(
              <div style={{marginTop:6,background:T.orange+"0e",borderRadius:9,padding:"8px 12px",fontSize:11,color:T.orange,lineHeight:1.55}}>
                📦 Box Jumps: registrás REPS (cantidad de saltos) y ALTURA del cajón en cm. Progresión: subí 5cm cuando las reps sean fáciles.
              </div>
            )}
          </div>
        )}
        <Row g={10}>
          <button onClick={onDelete} className="tap" style={{flex:1,background:T.red+"14",border:`1px solid ${T.red}30`,borderRadius:12,padding:"13px",color:T.red,fontSize:13,fontWeight:700,cursor:"pointer"}}>🗑 Eliminar</button>
          <button onClick={()=>{
            try{
              const safe={...e,
                link:(e.link||"").replace(/[`'"\\]/g,"").trim(),
                tip:(e.tip||"").trim(),
                name:(e.name||"").trim(),
                focus:(e.focus||"").trim(),
              };
              onSave(safe);
            }catch(err){console.warn("save err",err);}
          }} className="tap" style={{flex:2,background:T.acc,color:T.bg,border:"none",borderRadius:12,padding:"13px",fontFamily:"'Bebas Neue'",fontSize:18,letterSpacing:"0.08em",cursor:"pointer"}}>GUARDAR</button>
        </Row>
      </div>
    </div>
  );
}

/* ─── ADD EXERCISE MODAL ─────────────────────────────────── */
function AddExModal({phases,onAdd,onClose}){
  const[e,setE]=useState({id:uid(),name:"",sets:"3",reps:"10",rest:"90s",phase:phases[0]||"BLOQUE A",phaseColor:T.blue,tip:"",link:"",xfer:false,trackable:false,liftKey:"",focus:""});
  const f=(k,v)=>setE(p=>({...p,[k]:v}));
  const ok=e.name.trim().length>0;
  return(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"#000000e8",zIndex:500,display:"flex",alignItems:"flex-end"}}>
      <div onClick={ev=>ev.stopPropagation()} className="up" style={{background:T.surf,borderRadius:"22px 22px 0 0",padding:"20px 20px 36px",width:"100%",maxWidth:480,margin:"0 auto",maxHeight:"90vh",overflowY:"auto",border:`1px solid ${T.borderB}`}}>
        <Row j="space-between" style={{marginBottom:16}}>
          <BB s={18} c={T.green}>NUEVO EJERCICIO</BB>
          <button onClick={onClose} style={{background:"none",border:"none",color:T.muted,fontSize:22,cursor:"pointer"}}>×</button>
        </Row>
        {[["NOMBRE *","name","text","Nombre del ejercicio"],["SERIES","sets","text","Ej: 4"],["REPS","reps","text","Ej: 8-10"],["DESCANSO","rest","text","Ej: 90s"]].map(([lbl,field,type,ph])=>(
          <div key={field} style={{marginBottom:11}}>
            <MM s={9} c={T.muted}>{lbl}</MM>
            <input type={type} value={e[field]||""} onChange={ev=>f(field,ev.target.value)} placeholder={ph}
              style={{...INP(),marginTop:5}}/>
          </div>
        ))}
        <div style={{marginBottom:11}}>
          <MM s={9} c={T.muted}>FASE *</MM>
          <select value={e.phase} onChange={ev=>f("phase",ev.target.value)} style={{...INP({appearance:"none"}),marginTop:5}}>
            {phases.map(p=><option key={p} value={p}>{p}</option>)}
            <option value="NUEVA FASE">+ Nueva fase personalizada</option>
          </select>
        </div>
        <div style={{marginBottom:11}}>
          <MM s={9} c={T.muted}>NOTA DE TÉCNICA</MM>
          <textarea value={e.tip||""} onChange={ev=>f("tip",ev.target.value)} placeholder="Cómo ejecutarlo..." rows={2}
            style={{...INP({resize:"none",lineHeight:1.6,fontSize:13}),marginTop:5}}/>
        </div>
        <div style={{marginBottom:14}}>
          <MM s={9} c={T.muted}>LINK DE REFERENCIA</MM>
          <input value={e.link||""} onChange={ev=>f("link",ev.target.value)} placeholder="https://youtube.com/..."
            style={{...INP({color:T.cyan}),marginTop:5}}/>
        </div>
        <Row g={14} style={{marginBottom:14,flexWrap:"wrap"}}>
          {[["xfer","⚡ Transferencia fútbol",T.acc],["trackable","📊 Registrar peso/reps",T.blue]].map(([key,label,color])=>(
            <Row key={key} g={8} style={{cursor:"pointer"}} onClick={()=>f(key,!e[key])}>
              <div style={{width:22,height:22,borderRadius:6,background:e[key]?color:"transparent",border:`2px solid ${e[key]?color:T.borderB}`,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}>
                {e[key]&&<span style={{fontSize:11,color:T.bg,fontWeight:900}}>✓</span>}
              </div>
              <MM s={10}>{label}</MM>
            </Row>
          ))}
        </Row>
        {e.trackable&&(
          <div style={{marginBottom:14}}>
            <MM s={9} c={T.muted}>TIPO DE EJERCICIO</MM>
            <select value={e.liftKey||""} onChange={ev=>f("liftKey",ev.target.value)}
              style={{...INP({appearance:"none"}),marginTop:5}}>
              <option value="">— Sin tracking —</option>
              {Object.entries(LIFT_META).map(([k,m])=>(
                <option key={k} value={k}>{m.icon} {m.name} ({m.unit})</option>
              ))}
            </select>
          </div>
        )}
        <button onClick={()=>ok&&onAdd(e)} className="tap"
          style={{width:"100%",background:ok?T.green:T.dim,color:ok?T.bg:T.muted,border:"none",borderRadius:12,padding:"14px",fontFamily:"'Bebas Neue'",fontSize:18,letterSpacing:"0.08em",cursor:ok?"pointer":"not-allowed"}}>
          AGREGAR EJERCICIO
        </button>
      </div>
    </div>
  );
}

/* ─── SESSION VIEW ───────────────────────────────────────── */
function SessionView({day,setDay,history,setHistory}){
  const[openPhase,setOpenPhase]=useState(null);
  const[checked,setChecked]=useState({});
  const[editEx,setEditEx]=useState(null);
  const[addEx,setAddEx]=useState(false);
  const[logEx,setLogEx]=useState(null);
  const[showNut,setShowNut]=useState(false);
  const[editMode,setEditMode]=useState(false);
  const[timer,setTimer]=useState(null);

  useEffect(()=>{
    const phases=[...new Set(day.exercises.map(e=>e.phase))];
    if(phases.length>0&&!openPhase) setOpenPhase(phases[0]);
  },[day.id]);

  const phases=[...new Set(day.exercises.map(e=>e.phase))];
  const allEx=day.exercises.length;
  const doneCount=Object.values(checked).filter(Boolean).length;

  function saveEx(updated){
    try{
      const safe={
        ...updated,
        link:(updated.link||"").trim(),
        tip:(updated.tip||"").trim(),
        name:(updated.name||"").trim(),
        focus:(updated.focus||"").trim(),
        sets:(updated.sets||"").toString(),
        reps:(updated.reps||"").toString(),
        rest:(updated.rest||"").toString(),
        phase:(updated.phase||"").toString(),
      };
      setDay(d=>({...d,exercises:d.exercises.map(e=>e.id===safe.id?safe:e)}));
      setEditEx(null);
    }catch(err){
      console.warn("saveEx error",err);
      setEditEx(null);
    }
  }
  function delEx(id){setDay(d=>({...d,exercises:d.exercises.filter(e=>e.id!==id)}));setEditEx(null);}
  function addNewEx(ex){setDay(d=>({...d,exercises:[...d.exercises,ex]}));setAddEx(false);}
  function saveLog(entry){setHistory(p=>[entry,...p]);}

  return(
    <div>
      {/* Header */}
      <div style={{padding:"20px 20px 16px",background:`linear-gradient(145deg,${day.color}0e,${T.bg} 55%)`,borderBottom:`1px solid ${T.border}`}}>
        <Row j="space-between" style={{marginBottom:8}}>
          <Row g={10}>
            <span style={{fontSize:26}}>{day.icon}</span>
            <div>
              <BB s={22} c={day.color}>{day.label}</BB>
              <div style={{marginTop:2}}><MM s={10}>{day.goal} · {day.duration}</MM></div>
            </div>
          </Row>
          <button onClick={()=>setEditMode(m=>!m)} className="tap"
            style={{background:editMode?T.orange+"22":T.dim,border:`1px solid ${editMode?T.orange+"55":T.border}`,borderRadius:9,padding:"7px 13px",color:editMode?T.orange:T.muted,fontSize:11,fontWeight:700,cursor:"pointer"}}>
            {editMode?"✓ LISTO":"✏️ EDITAR"}
          </button>
        </Row>
        <div style={{background:T.dim,borderRadius:3,height:4,overflow:"hidden",marginBottom:10}}>
          <div style={{width:`${allEx>0?(doneCount/allEx)*100:0}%`,height:"100%",background:day.color,borderRadius:3,transition:"width .4s",boxShadow:`0 0 8px ${day.color}88`}}/>
        </div>
        <div style={{background:day.color+"08",borderRadius:11,padding:"10px 13px",borderLeft:`3px solid ${day.color}44`}}>
          <MM s={9} c={day.color}>¿POR QUÉ ESTE DÍA?</MM>
          <div style={{fontSize:11,color:T.muted,marginTop:3,lineHeight:1.6}}>{day.why}</div>
        </div>
      </div>

      {/* Nutrition */}
      <div style={{borderBottom:`1px solid ${T.border}`}}>
        <div onClick={()=>setShowNut(s=>!s)} style={{padding:"12px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer"}}>
          <Row g={8}><span style={{fontSize:15}}>🥗</span><BB s={13} c={T.gold} ls="0.06em">NUTRICIÓN HOY</BB></Row>
          <span style={{color:T.muted,fontSize:12,transform:showNut?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
        </div>
        {showNut&&day.nutrition.pre&&(
          <div className="up" style={{padding:"0 20px 16px",display:"flex",flexDirection:"column",gap:8}}>
            {[["PRE",day.nutrition.pre,T.orange],["POST",day.nutrition.post,T.green]].map(([l,v,c])=>v?(
              <div key={l} style={{background:c+"08",border:`1px solid ${c}18`,borderRadius:10,padding:"10px 13px"}}>
                <MM s={9} c={c}>{l}</MM>
                <div style={{fontSize:12,color:T.text,marginTop:4,lineHeight:1.6}}>{v}</div>
              </div>
            ):null)}
          </div>
        )}
      </div>

      {/* Phases */}
      {phases.map(phase=>{
        const phExs=day.exercises.filter(e=>e.phase===phase);
        const phColor=phExs[0]?.phaseColor||T.blue;
        const isOpen=openPhase===phase;
        const phaseDone=phExs.filter(ex=>checked[ex.id]).length;
        return(
          <div key={phase} style={{borderBottom:`1px solid ${T.border}`}}>
            <div onClick={()=>setOpenPhase(isOpen?null:phase)}
              style={{padding:"13px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",cursor:"pointer",background:isOpen?phColor+"07":"transparent",userSelect:"none"}}>
              <Row g={10}>
                <div style={{width:3,height:36,borderRadius:2,background:phColor,flexShrink:0}}/>
                <BB s={14} c={phColor} ls="0.07em">{phase}</BB>
              </Row>
              <Row g={8}>
                {phaseDone>0&&<Chip c={phColor} tiny>{phaseDone}/{phExs.length}</Chip>}
                <span style={{color:T.muted,fontSize:13,transform:isOpen?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
              </Row>
            </div>
            {isOpen&&(
              <div className="up" style={{background:T.surf}}>
                {phExs.map((ex,i)=>{
                  const isDone=!!checked[ex.id];
                  const lm=ex.liftKey?LIFT_META[ex.liftKey]:null;
                  const prevEntry=ex.liftKey?history.filter(h=>h.liftKey===ex.liftKey).sort((a,b)=>b.date.localeCompare(a.date))[0]:null;
                  const restSec=ex.rest?.match(/(\d+)s/)?.[1];
                  const isBoxJ=ex.liftKey==="boxjump";
                  return(
                    <div key={ex.id} style={{opacity:isDone?.38:1,transition:"opacity .2s"}}>
                      <div style={{padding:"14px 20px",display:"flex",gap:12,alignItems:"flex-start"}}>
                        <button onClick={()=>setChecked(p=>({...p,[ex.id]:!p[ex.id]}))} className="tap"
                          style={{width:24,height:24,borderRadius:7,flexShrink:0,marginTop:1,background:isDone?phColor:"transparent",border:`2px solid ${isDone?phColor:T.borderB}`,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}>
                          {isDone&&<span style={{fontSize:12,color:T.bg,fontWeight:900}}>✓</span>}
                        </button>
                        <div style={{flex:1,minWidth:0}}>
                          <Row g={8} wrap style={{marginBottom:4}}>
                            <span style={{fontSize:13,fontWeight:600,color:ex.xfer?phColor:T.text,textDecoration:isDone?"line-through":"none"}}>{ex.name}</span>
                            {ex.xfer&&<Chip c={phColor} tiny>⚡</Chip>}
                            {isBoxJ&&<Chip c={T.orange} tiny>📦 cm</Chip>}
                          </Row>
                          {(ex.sets||ex.reps)&&(
                            <Row g={10} wrap style={{marginBottom:3}}>
                              {ex.sets&&<MM s={11} c={T.muted}>{ex.sets} series</MM>}
                              {ex.reps&&<MM s={11} c={T.text} bold>{ex.reps}</MM>}
                              {ex.rest&&<MM s={11} c={T.muted}>· {ex.rest}</MM>}
                            </Row>
                          )}
                          {ex.focus&&<div style={{marginTop:3}}><Chip c={T.acc} tiny>🎯 {ex.focus}</Chip></div>}
                          {isBoxJ&&<div style={{marginTop:5,fontSize:11,color:T.orange,lineHeight:1.5,fontWeight:500}}>📦 Registrá: saltos × altura del cajón (cm)</div>}
                          {ex.tip&&<div style={{marginTop:7,fontSize:11,color:T.muted,lineHeight:1.6,paddingLeft:10,borderLeft:`2px solid ${phColor}33`}}>{ex.tip}</div>}
                          {/* Link */}
                          {ex.link&&ex.link.length>5&&(
                            <div style={{marginTop:7}}>
                              <a href={ex.link} target="_blank" rel="noopener noreferrer"
                                style={{display:"inline-flex",alignItems:"center",gap:6,background:T.blue+"12",border:`1px solid ${T.blue}25`,borderRadius:8,padding:"5px 10px",color:T.blue,fontSize:11,fontWeight:600,textDecoration:"none"}}
                                onClick={e=>{e.stopPropagation();}}>
                                🎥 Ver técnica
                              </a>
                            </div>
                          )}
                          {/* Previous + progression */}
                          {prevEntry&&(
                            <div style={{marginTop:8,background:T.blue+"08",borderRadius:9,padding:"8px 11px"}}>
                              <Row g={12} wrap>
                                <MM s={10} c={T.blue}>
                                  Último: <span style={{color:isBoxJ?T.orange:T.gold,fontWeight:700}}>
                                    {isBoxJ?`${prevEntry.maxWeight}cm (${prevEntry.sets[0]?.reps} saltos)`:
                                     `${prevEntry.maxWeight}${lm?.unit||"kg"}`}
                                  </span> — {fmtD(prevEntry.date)}
                                </MM>
                              </Row>
                            </div>
                          )}
                          {/* Action buttons */}
                          <Row g={8} wrap style={{marginTop:8}}>
                            {ex.trackable&&(
                              <button onClick={()=>setLogEx(ex)} className="tap"
                                style={{background:T.acc+"14",border:`1px solid ${T.acc}28`,borderRadius:8,padding:"6px 12px",color:T.acc,fontSize:11,fontWeight:700,cursor:"pointer"}}>
                                📝 {prevEntry?"Registrar":"Primer registro"}
                              </button>
                            )}
                            {editMode&&(
                              <button onClick={()=>setEditEx(ex)} className="tap"
                                style={{background:T.orange+"12",border:`1px solid ${T.orange}25`,borderRadius:8,padding:"6px 12px",color:T.orange,fontSize:11,fontWeight:600,cursor:"pointer"}}>
                                ✏️ Editar
                              </button>
                            )}
                          </Row>
                        </div>
                        {restSec&&(
                          <button onClick={()=>setTimer(parseInt(restSec))} className="tap"
                            style={{background:"transparent",border:`1px solid ${T.borderB}`,borderRadius:9,padding:"6px 10px",color:T.muted,fontSize:11,cursor:"pointer",flexShrink:0}}>⏱</button>
                        )}
                      </div>
                      {i<phExs.length-1&&<HR ml={56}/>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {editMode&&(
        <div style={{padding:"14px 20px"}}>
          <button onClick={()=>setAddEx(true)} className="tap"
            style={{width:"100%",background:T.green+"12",border:`1px solid ${T.green}28`,borderRadius:12,padding:"13px",color:T.green,fontSize:13,fontWeight:700,cursor:"pointer"}}>
            + AGREGAR EJERCICIO
          </button>
        </div>
      )}

      {day.coachNote&&(
        <div style={{padding:"14px 20px 24px"}}>
          <div style={{background:T.gold+"07",border:`1px solid ${T.gold}16`,borderRadius:12,padding:"12px 15px",display:"flex",gap:10}}>
            <span style={{fontSize:18,flexShrink:0}}>👨‍💼</span>
            <div style={{fontSize:12,color:T.muted,lineHeight:1.6}}>
              <span style={{color:T.gold,fontWeight:700}}>Preparador: </span>{day.coachNote}
            </div>
          </div>
        </div>
      )}

      {editEx&&<ExEditor ex={editEx} phases={phases} onSave={saveEx} onClose={()=>setEditEx(null)} onDelete={()=>delEx(editEx.id)}/>}
      {addEx&&<AddExModal phases={phases} onAdd={addNewEx} onClose={()=>setAddEx(false)}/>}
      {logEx&&<LogModal exercise={logEx} history={history} onSave={saveLog} onClose={()=>setLogEx(null)}/>}
      {timer!=null&&<RestTimer seconds={timer} onClose={()=>setTimer(null)}/>}
    </div>
  );
}

/* ─── TRACKER VIEW ───────────────────────────────────────── */
function TrackerView({history,bodyLog,setBodyLog,profileName}){
  const[selKey,setSelKey]=useState("all");
  const[bwInput,setBwInput]=useState("");
  const[bwNote,setBwNote]=useState("");
  const[bwSaved,setBwSaved]=useState(false);
  const ts=td();

  function saveBW(){
    if(!bwInput) return;
    setBodyLog(p=>[{id:uid(),date:ts,weight:Number(bwInput),note:bwNote},...p.filter(b=>b.date!==ts)]);
    setBwInput(""); setBwNote(""); setBwSaved(true);
    setTimeout(()=>setBwSaved(false),1800);
  }

  const liftKeys=[...new Set(history.map(h=>h.liftKey))];

  // Chart data for selected key
  const chartData=selKey!=="all"
    ? history.filter(h=>h.liftKey===selKey).sort((a,b)=>a.date.localeCompare(b.date))
        .map(e=>({val:Math.max(...e.sets.map(s=>s.weight),0),date:e.date}))
    : [];

  const lm=selKey!=="all"?LIFT_META[selKey]:null;
  const isBoxJ=selKey==="boxjump";

  // All PRs
  const prs={};
  history.forEach(h=>{if(!prs[h.liftKey]||h.maxWeight>prs[h.liftKey].weight)prs[h.liftKey]={weight:h.maxWeight,date:h.date,name:h.liftName};});

  // Streak
  const allDates=[...new Set(history.map(h=>h.date))].sort().reverse();
  let streak=0; const base=new Date();
  for(let i=0;i<60;i++){const d=new Date(base);d.setDate(base.getDate()-i);const k=d.toISOString().split("T")[0];if(allDates.includes(k))streak++;else if(i>0)break;}

  // Week volumes
  const getWVol=(off)=>{
    const now=new Date(),dow=now.getDay()===0?6:now.getDay()-1;
    const start=new Date(now);start.setDate(now.getDate()-dow-(off*7));
    const end=new Date(start);end.setDate(start.getDate()+6);
    return history.filter(h=>{const d=new Date(h.date);return d>=start&&d<=end;}).reduce((a,h)=>a+h.totalVolume,0);
  };
  const thisW=getWVol(0),lastW=getWVol(1);
  const vdiff=thisW-lastW,vpct=lastW>0?Math.round((vdiff/lastW)*100):0;

  // Weekly days chart
  const weekDays=Array.from({length:7}).map((_,i)=>{
    const d=new Date();d.setDate(d.getDate()-(6-i));
    const k=d.toISOString().split("T")[0];
    const vol=history.filter(h=>h.date===k).reduce((a,h)=>a+h.totalVolume,0);
    return{label:["L","M","X","J","V","S","D"][i],vol,key:k};
  });
  const maxVol=Math.max(...weekDays.map(d=>d.vol),1);

  // Fatigue alert
  const last3=Array.from({length:3}).map((_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return allDates.includes(d.toISOString().split("T")[0]);});
  const fatigue=last3.every(Boolean);

  // Body weight chart
  const bwSorted=[...bodyLog].sort((a,b)=>a.date.localeCompare(b.date));
  const bwChart=bwSorted.slice(-14).map(b=>({val:b.weight,date:b.date}));

  // 1RM table
  const oneRMs=liftKeys.filter(k=>!["run","sprint","plank"].includes(k)).map(k=>{
    const entries=history.filter(h=>h.liftKey===k);
    const best=entries.reduce((b,h)=>Math.max(b,h.sets.reduce((bx,s)=>Math.max(bx,calc1RM(s.weight,s.reps)),0)),0);
    const prW=prs[k]?.weight||0;
    const liftMeta=LIFT_META[k];
    return{key:k,name:entries[0]?.liftName||k,best1RM:best,pr:prW,unit:liftMeta?.unit||"kg",isBoxJ:k==="boxjump"};
  }).filter(x=>x.pr>0);

  // Category volume this week
  const inferiorKeys=["squat","rdl","bulg","hipthrust","boxjump","legpress","jump"];
  const superiorKeys=["bench","ohp","pushpress","row","pullup","curl","tricep","facepull","landmine"];
  const potenciaKeys=["slam","medball"];
  const cardioKeys=["sprint","run"];
  const catVol={inferior:0,superior:0,potencia:0,cardio:0};
  history.filter(h=>{const d=new Date(h.date),now=new Date(),dow=now.getDay()===0?6:now.getDay()-1;const s=new Date(now);s.setDate(now.getDate()-dow);return d>=s;}).forEach(h=>{
    if(inferiorKeys.includes(h.liftKey))catVol.inferior+=h.totalVolume;
    else if(superiorKeys.includes(h.liftKey))catVol.superior+=h.totalVolume;
    else if(potenciaKeys.includes(h.liftKey))catVol.potencia+=h.totalVolume;
    else if(cardioKeys.includes(h.liftKey))catVol.cardio+=h.totalVolume;
  });
  const catMax=Math.max(...Object.values(catVol),1);

  return(
    <div style={{padding:"20px 20px 0",display:"flex",flexDirection:"column",gap:16}}>
      <BB s={13} c={T.muted} ls="0.18em">TRACKER — {profileName?.toUpperCase()}</BB>

      {/* Fatigue */}
      {fatigue&&(
        <div className="pop" style={{background:T.red+"0a",border:`1px solid ${T.red}28`,borderRadius:12,padding:"12px 15px"}}>
          <Row g={10}>
            <span style={{fontSize:20}}>⚠️</span>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:T.red}}>Fatiga acumulada — 3+ días activos</div>
              <div style={{fontSize:11,color:T.muted,marginTop:2,lineHeight:1.5}}>Considerá un día de recuperación activa hoy.</div>
            </div>
          </Row>
        </div>
      )}

      {/* Summary stats */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
        {[
          {l:"RACHA",v:`${streak}d`,c:T.orange,icon:"🔥"},
          {l:"ESTA SEMANA",v:thisW>0?`${(thisW/1000).toFixed(1)}k`:"0kg",c:T.acc,icon:"📊"},
          {l:"VS ANTERIOR",v:lastW>0?(vdiff>=0?`+${vpct}%`:`${vpct}%`):"—",c:vdiff>=0?T.green:T.red,icon:"📈"},
        ].map((s,i)=>(
          <div key={i} style={{background:T.card,border:`1px solid ${s.c}18`,borderRadius:14,padding:"14px 10px",textAlign:"center",position:"relative",overflow:"hidden"}}>
            <div style={{position:"absolute",top:8,right:10,fontSize:18,opacity:.1}}>{s.icon}</div>
            <MM s={8}>{s.l}</MM>
            <div style={{marginTop:5}}><BB s={26} c={s.c}>{s.v}</BB></div>
          </div>
        ))}
      </div>

      {/* Progress chart section */}
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:"18px 16px"}}>
        <Row j="space-between" style={{marginBottom:12}}>
          <BB s={13} c={T.acc} ls="0.1em">GRÁFICO DE PROGRESIÓN</BB>
          {selKey!=="all"&&lm&&<Chip c={isBoxJ?T.orange:T.acc} tiny>{isBoxJ?"📦 altura":"⚖️"} {lm.unit}</Chip>}
        </Row>
        {/* Lift selector */}
        <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:8,WebkitOverflowScrolling:"touch"}}>
          {liftKeys.map(k=>{
            const m=LIFT_META[k];
            const isBoxK=k==="boxjump";
            return(
              <button key={k} onClick={()=>setSelKey(k)} className="tap"
                style={{background:selKey===k?(isBoxK?T.orange:T.acc)+"22":T.dim,
                  border:`1px solid ${selKey===k?(isBoxK?T.orange:T.acc):T.border}`,
                  borderRadius:9,padding:"6px 12px",color:selKey===k?(isBoxK?T.orange:T.acc):T.muted,
                  fontSize:10,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
                {m?.icon||"🏋️"} {k}
              </button>
            );
          })}
        </div>

        {selKey==="all"?(
          <div style={{padding:"24px 0",textAlign:"center"}}>
            <MM s={12} c={T.muted}>Seleccioná un ejercicio para ver su progresión</MM>
          </div>
        ):(
          <>
            {isBoxJ&&(
              <div style={{background:T.orange+"0e",border:`1px solid ${T.orange}22`,borderRadius:10,padding:"10px 13px",marginBottom:12}}>
                <MM s={9} c={T.orange} bold>📦 CÓMO LEER ESTE GRÁFICO — BOX JUMPS</MM>
                <div style={{fontSize:11,color:T.muted,marginTop:4,lineHeight:1.6}}>
                  El eje Y muestra la <strong>altura del cajón en cm</strong>. Cuando la línea sube = estás saltando desde un cajón más alto. Progresión: subí 5cm cuando 8 reps sean cómodas.
                </div>
              </div>
            )}
            <LineChart
              data={chartData}
              color={isBoxJ?T.orange:T.acc}
              unit={lm?.unit||"kg"}
              height={160}
              label={isBoxJ?"PROGRESIÓN ALTURA CAJÓN (cm)":"PROGRESIÓN DE PESO"}
            />
            {chartData.length>=2&&(
              <div style={{marginTop:12,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
                {[
                  {l:"PR",v:`${Math.max(...chartData.map(d=>d.val))}${lm?.unit||"kg"}`,c:T.gold},
                  {l:"ACTUAL",v:`${chartData[chartData.length-1]?.val}${lm?.unit||"kg"}`,c:isBoxJ?T.orange:T.acc},
                  {l:"MEJORA",v:chartData.length>=2?`+${chartData[chartData.length-1]?.val-chartData[0]?.val}${lm?.unit||"kg"}`:"—",c:T.green},
                ].map((s,i)=>(
                  <div key={i} style={{background:T.dim,borderRadius:10,padding:"10px 8px",textAlign:"center"}}>
                    <MM s={8}>{s.l}</MM>
                    <div style={{marginTop:3}}><BB s={18} c={s.c}>{s.v}</BB></div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Weekly volume bar chart */}
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:"18px 16px"}}>
        <Row j="space-between" style={{marginBottom:14}}>
          <BB s={13} c={T.text} ls="0.1em">CARGA SEMANAL</BB>
          <MM s={10}>{weekDays.filter(d=>d.vol>0).length} sesiones</MM>
        </Row>
        <BarChart days={weekDays} maxVal={maxVol} today={ts}/>
        {lastW>0&&(
          <div style={{marginTop:12,background:T.dim,borderRadius:10,padding:"10px 13px",display:"flex",flexDirection:"column",gap:5}}>
            {[["Esta semana",thisW,T.acc],["Semana anterior",lastW,T.muted],["Diferencia",`${vdiff>=0?"+":""}${vdiff.toLocaleString()} (${vdiff>=0?"+":""}${vpct}%)`,vdiff>=0?T.green:T.red]].map(([l,v,c])=>(
              <Row key={l} j="space-between">
                <MM s={10}>{l}</MM>
                <MM s={11} c={c} bold>{typeof v==="number"?v.toLocaleString()+" kg":v}</MM>
              </Row>
            ))}
          </div>
        )}
      </div>

      {/* Volume by category */}
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:"18px 16px"}}>
        <BB s={13} c={T.text} ls="0.1em">VOLUMEN POR CATEGORÍA (esta semana)</BB>
        <div style={{display:"flex",flexDirection:"column",gap:11,marginTop:14}}>
          {[["Tren Inferior",catVol.inferior,T.acc],["Tren Superior",catVol.superior,T.purple],["Potencia",catVol.potencia,T.red],["Cardio / Zona 2",catVol.cardio,T.cyan]].map(([l,v,c])=>(
            <div key={l}>
              <Row j="space-between" style={{marginBottom:5}}>
                <MM s={11}>{l}</MM>
                <MM s={11} c={c} bold>{v.toLocaleString()} kg</MM>
              </Row>
              <div style={{background:T.dim,borderRadius:3,height:7,overflow:"hidden"}}>
                <div style={{width:`${(v/catMax)*100}%`,height:"100%",background:c,borderRadius:3,transition:"width .8s ease",boxShadow:`0 0 6px ${c}44`}}/>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PRs + 1RM */}
      {oneRMs.length>0&&(
        <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:"18px 16px"}}>
          <Row j="space-between" style={{marginBottom:4}}>
            <BB s={13} c={T.purple} ls="0.1em">PRs + 1RM ESTIMADO</BB>
            <MM s={9} c={T.muted}>Fórmula Epley</MM>
          </Row>
          <div style={{fontSize:11,color:T.muted,marginBottom:12,lineHeight:1.5}}>El 1RM estimado es una referencia, no para levantar sin preparación.</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {oneRMs.map(l=>(
              <div key={l.key} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 13px",background:T.dim,borderRadius:11}}>
                <div style={{flex:1}}>
                  <div style={{fontSize:13,fontWeight:600,color:T.text}}>{l.name}</div>
                  {l.isBoxJ?(
                    <MM s={10} c={T.orange}>PR altura: {l.pr}cm — subí 5cm para progresar</MM>
                  ):(
                    <MM s={10} c={T.muted}>PR: {l.pr}{l.unit}</MM>
                  )}
                </div>
                <div style={{textAlign:"right"}}>
                  {l.isBoxJ?(
                    <><BB s={22} c={T.orange}>{l.pr}</BB><MM s={11} c={T.muted}> cm</MM></>
                  ):(
                    <>
                      <BB s={22} c={T.gold}>{l.pr}</BB><MM s={11} c={T.muted}> {l.unit}</MM>
                      {l.best1RM>0&&<div><MM s={10} c={T.purple}>1RM ≈ {l.best1RM}kg</MM></div>}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Body weight */}
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:"18px 16px"}}>
        <BB s={13} c={T.blue} ls="0.1em">⚖️ PESO CORPORAL</BB>
        <Row g={8} style={{marginTop:12,alignItems:"flex-start",flexWrap:"wrap"}}>
          <input type="number" value={bwInput} onChange={e=>setBwInput(e.target.value)} placeholder="64.0" step={0.1}
            style={{...INP({width:90,textAlign:"center",fontSize:16,color:T.blue,fontWeight:700}),flex:"none"}}/>
          <MM s={11} c={T.muted} style={{alignSelf:"center"}}>kg</MM>
          <input value={bwNote} onChange={e=>setBwNote(e.target.value)} placeholder="nota..."
            style={{...INP({fontSize:12}),flex:1,minWidth:80}}/>
          <button onClick={saveBW} className="tap"
            style={{background:T.blue+"22",border:`1px solid ${T.blue}44`,borderRadius:10,padding:"10px 14px",color:bwSaved?T.green:T.blue,fontSize:12,fontWeight:700,cursor:"pointer",flexShrink:0,transition:"color .3s"}}>
            {bwSaved?"✓ OK":"Guardar"}
          </button>
        </Row>
        {bwChart.length>=2&&(
          <div style={{marginTop:14}}>
            <LineChart data={bwChart} color={T.blue} unit="kg" height={120} label="EVOLUCIÓN PESO CORPORAL"/>
            <div style={{marginTop:10,background:T.dim,borderRadius:10,padding:"9px 12px",display:"flex",flexDirection:"column",gap:5}}>
              {[
                ["Actual",`${bwChart[bwChart.length-1]?.val} kg`,T.blue],
                ["Hace 7 días",`${bwChart.length>=2?bwChart[Math.max(0,bwChart.length-8)]?.val||bwChart[0].val:bwChart[0].val} kg`,T.muted],
              ].map(([l,v,c])=>(
                <Row key={l} j="space-between"><MM s={10}>{l}</MM><MM s={11} c={c} bold>{v}</MM></Row>
              ))}
            </div>
          </div>
        )}
        {bwChart.length===0&&<div style={{marginTop:10,fontSize:11,color:T.muted,lineHeight:1.6}}>Registrá tu peso hoy para empezar a ver la evolución.</div>}
      </div>
      <div style={{height:24}}/>
    </div>
  );
}

/* ─── HISTORY VIEW ───────────────────────────────────────── */
function HistoryView({history,setHistory}){
  const[filterKey,setFilterKey]=useState("all");
  const[expandedId,setExpandedId]=useState(null);
  const keys=[...new Set(history.map(h=>h.liftKey))];
  const filtered=filterKey==="all"?history:history.filter(h=>h.liftKey===filterKey);
  const sorted=[...filtered].sort((a,b)=>b.date.localeCompare(a.date));
  const prs={};history.forEach(h=>{if(!prs[h.liftKey]||h.maxWeight>prs[h.liftKey].weight)prs[h.liftKey]={weight:h.maxWeight,date:h.date,name:h.liftName,unit:h.unit};});
  const isBoxJ=filterKey==="boxjump";

  return(
    <div style={{padding:"20px 20px 0",display:"flex",flexDirection:"column",gap:14}}>
      <Row j="space-between">
        <BB s={13} c={T.muted} ls="0.18em">HISTORIAL</BB>
        <MM s={10}>{history.length} registros</MM>
      </Row>
      {/* PRs */}
      {Object.keys(prs).length>0&&(
        <div>
          <MM s={9} c={T.gold}>🏆 RÉCORDS PERSONALES</MM>
          <div style={{display:"flex",gap:8,marginTop:8,overflowX:"auto",paddingBottom:4}}>
            {Object.entries(prs).map(([key,pr])=>{
              const m=LIFT_META[key];
              const isBJ=key==="boxjump";
              return(
                <div key={key} style={{background:T.gold+"08",border:`1px solid ${T.gold}20`,borderRadius:12,padding:"11px 13px",minWidth:100,flexShrink:0,textAlign:"center"}}>
                  <div style={{fontSize:16,marginBottom:3}}>{m?.icon||"🏋️"}</div>
                  <MM s={8} c={T.muted}>{pr.name?.split(" ").slice(0,2).join(" ")}</MM>
                  <div style={{marginTop:4}}>
                    <BB s={24} c={isBJ?T.orange:T.gold}>{pr.weight}</BB>
                    <MM s={9} c={T.muted}> {pr.unit||"kg"}</MM>
                  </div>
                  {isBJ&&<MM s={8} c={T.orange}>altura cm</MM>}
                  <MM s={8} c={T.muted}>{fmtD(pr.date)}</MM>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Filter */}
      {keys.length>0&&(
        <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:2}}>
          <button onClick={()=>setFilterKey("all")} className="tap"
            style={{background:filterKey==="all"?T.acc+"22":T.card,border:`1px solid ${filterKey==="all"?T.acc:T.border}`,borderRadius:9,padding:"6px 12px",color:filterKey==="all"?T.acc:T.muted,fontSize:10,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>Todos</button>
          {keys.map(k=>{const m=LIFT_META[k];return(
            <button key={k} onClick={()=>setFilterKey(k)} className="tap"
              style={{background:filterKey===k?T.acc+"22":T.card,border:`1px solid ${filterKey===k?T.acc:T.border}`,borderRadius:9,padding:"6px 12px",color:filterKey===k?T.acc:T.muted,fontSize:10,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
              {m?.icon||"🏋️"} {k}
            </button>
          );})}
        </div>
      )}
      {sorted.length===0?(
        <div style={{padding:"60px 0",textAlign:"center"}}>
          <div style={{fontSize:44,marginBottom:14}}>📋</div>
          <BB s={18} c={T.muted}>SIN REGISTROS AÚN</BB>
          <div style={{marginTop:8,fontSize:12,color:T.muted,lineHeight:1.7}}>Abrí la sesión del día y tocá<br/>"Registrar" en cualquier ejercicio.</div>
        </div>
      ):sorted.map(entry=>{
        const isExp=expandedId===entry.id;
        const isPR=prs[entry.liftKey]?.weight===entry.maxWeight&&prs[entry.liftKey]?.date===entry.date;
        const isBJEntry=entry.liftKey==="boxjump";
        const m=LIFT_META[entry.liftKey];
        const best1RM=!isBJEntry?entry.sets.reduce((b,s)=>Math.max(b,calc1RM(s.weight,s.reps)),0):0;
        return(
          <div key={entry.id} style={{background:T.card,border:`1px solid ${isPR?T.gold+"44":T.border}`,borderRadius:14,overflow:"hidden"}}>
            <div onClick={()=>setExpandedId(isExp?null:entry.id)} style={{padding:"14px 16px",cursor:"pointer",background:isPR?T.gold+"04":"transparent"}}>
              <Row j="space-between">
                <div>
                  <Row g={7} style={{marginBottom:3}}>
                    <span style={{fontSize:13,fontWeight:600,color:T.text}}>{entry.liftName}</span>
                    {isPR&&<Chip c={T.gold} tiny>🏆 PR</Chip>}
                    {isBJEntry&&<Chip c={T.orange} tiny>📦 cajón</Chip>}
                  </Row>
                  <MM s={10} c={T.muted}>{entry.date} · {entry.sets.length} series</MM>
                </div>
                <div style={{textAlign:"right"}}>
                  <BB s={26} c={isPR?T.gold:isBJEntry?T.orange:T.acc}>{entry.maxWeight}</BB>
                  <MM s={10} c={T.muted}> {entry.unit||"kg"}</MM>
                </div>
              </Row>
              <Row g={14} style={{marginTop:6}}>
                {isBJEntry?(
                  <MM s={10}>📦 {entry.sets[0]?.reps} saltos × {entry.maxWeight}cm</MM>
                ):(
                  <MM s={10}>Vol: <span style={{color:T.acc,fontWeight:700}}>{entry.totalVolume.toLocaleString()}kg</span></MM>
                )}
                {best1RM>0&&<MM s={10}>1RM≈<span style={{color:T.purple,fontWeight:700}}>{best1RM}kg</span></MM>}
                <span style={{color:T.muted,fontSize:12,marginLeft:"auto"}}>{isExp?"▲":"▾"}</span>
              </Row>
            </div>
            {isExp&&(
              <div className="up" style={{background:T.surf,borderTop:`1px solid ${T.border}`,padding:"14px 16px"}}>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:8}}>
                  {entry.sets.map((s,i)=>(
                    <div key={i} style={{background:T.card,borderRadius:9,padding:"9px 8px",textAlign:"center"}}>
                      <MM s={9} c={T.muted}>S{i+1}</MM>
                      <div style={{marginTop:2}}>
                        <BB s={17} c={isBJEntry?T.orange:T.acc}>{s.weight}</BB>
                        <MM s={9} c={T.muted}>{entry.unit||"kg"}</MM>
                      </div>
                      <MM s={10}>{s.reps}{isBJEntry?" sal.":"r"}</MM>
                      {!isBJEntry&&s.weight>0&&<MM s={8} c={T.purple}>≈{calc1RM(s.weight,s.reps)}</MM>}
                    </div>
                  ))}
                </div>
                {entry.notes&&<div style={{fontSize:11,color:T.muted,fontStyle:"italic",paddingTop:8,borderTop:`1px solid ${T.border}`,lineHeight:1.5}}>💬 {entry.notes}</div>}
                <button onClick={()=>setHistory(p=>p.filter(h=>h.id!==entry.id))} className="tap"
                  style={{marginTop:10,background:T.red+"10",border:`1px solid ${T.red}22`,borderRadius:8,padding:"7px 14px",color:T.red,fontSize:11,fontWeight:600,cursor:"pointer"}}>
                  🗑 Eliminar
                </button>
              </div>
            )}
          </div>
        );
      })}
      <div style={{height:20}}/>
    </div>
  );
}

/* ─── SUPPLEMENTS ────────────────────────────────────────── */
function SuppsView({suppLog,setSuppLog}){
  const ts=td();
  const tl=suppLog[ts]||{};
  const tog=id=>setSuppLog(p=>{const d=p[ts]||{};return{...p,[ts]:{...d,[id]:{taken:!d[id]?.taken}}};});
  const streak=id=>{let s=0,b=new Date();for(let i=0;i<60;i++){const d=new Date(b);d.setDate(b.getDate()-i);const k=d.toISOString().split("T")[0];if(suppLog[k]?.[id]?.taken)s++;else if(i>0)break;}return s;};
  const weekA=id=>{let t=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=d.toISOString().split("T")[0];if(suppLog[k]?.[id]?.taken)t++;}return t;};
  return(
    <div style={{padding:"20px 20px 0",display:"flex",flexDirection:"column",gap:14}}>
      <BB s={13} c={T.muted} ls="0.18em">SUPLEMENTACIÓN</BB>
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:16,overflow:"hidden"}}>
        <div style={{padding:"11px 16px",background:T.dim,borderBottom:`1px solid ${T.border}`}}><BB s={12} c={T.acc} ls="0.12em">✓ CHECK DIARIO</BB></div>
        {SUPPS.map((s,i)=>{
          const taken=tl[s.id]?.taken||false;
          return(
            <div key={s.id}>
              <div style={{padding:"14px 16px",display:"flex",gap:12,alignItems:"flex-start"}}>
                <button onClick={()=>tog(s.id)} className="tap"
                  style={{width:30,height:30,borderRadius:9,flexShrink:0,background:taken?s.color:"transparent",border:`2px solid ${taken?s.color:T.borderB}`,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",marginTop:1,transition:"all .2s"}}>
                  {taken&&<span style={{fontSize:14,color:T.bg,fontWeight:900}}>✓</span>}
                </button>
                <div style={{flex:1}}>
                  <Row g={8} wrap style={{marginBottom:4}}>
                    <span style={{fontSize:18}}>{s.icon}</span>
                    <span style={{fontSize:14,fontWeight:700,color:taken?s.color:T.text}}>{s.name}</span>
                    <Chip c={s.color} tiny>{s.dose}</Chip>
                    {s.optional&&<Chip c={T.muted} tiny>opcional</Chip>}
                  </Row>
                  <div style={{fontSize:11,color:T.muted,lineHeight:1.6,marginBottom:5}}>
                    <span style={{color:s.color,fontWeight:600}}>⏰ </span>{s.timing}
                  </div>
                  <Row g={12}>
                    <MM s={10} c={s.color}>🔥 {streak(s.id)} días racha</MM>
                    <MM s={10}>{weekA(s.id)}/7 esta semana</MM>
                  </Row>
                </div>
              </div>
              {i<SUPPS.length-1&&<HR/>}
            </div>
          );
        })}
      </div>
      {/* 7 day bars */}
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:"14px 16px"}}>
        <BB s={11} c={T.muted} ls="0.14em">ADHERENCIA 7 DÍAS</BB>
        <div style={{marginTop:12,display:"flex",flexDirection:"column",gap:12}}>
          {SUPPS.filter(s=>!s.optional).map(s=>(
            <div key={s.id}>
              <Row j="space-between" style={{marginBottom:6}}>
                <MM s={10}>{s.icon} {s.name}</MM>
                <MM s={10} c={s.color} bold>{weekA(s.id)}/7</MM>
              </Row>
              <div style={{display:"flex",gap:4}}>
                {Array.from({length:7}).map((_,i)=>{
                  const d=new Date();d.setDate(d.getDate()-(6-i));
                  const k=d.toISOString().split("T")[0];
                  const taken=suppLog[k]?.[s.id]?.taken;
                  const isT=k===ts;
                  return <div key={i} style={{flex:1,height:30,borderRadius:6,background:taken?s.color:T.dim,border:isT?`1.5px solid ${s.color}77`:"none",boxShadow:taken?`0 0 8px ${s.color}44`:"none",transition:"all .3s"}}/>;
                })}
              </div>
            </div>
          ))}
          <Row j="space-around">
            {["L","M","X","J","V","S","D"].map((d,i)=><div key={i} style={{flex:1,textAlign:"center"}}><MM s={9}>{d}</MM></div>)}
          </Row>
        </div>
      </div>
      {/* Stack guide */}
      <div style={{background:T.acc+"06",border:`1px solid ${T.acc}20`,borderRadius:14,padding:"16px"}}>
        <BB s={13} c={T.acc} ls="0.1em">💡 TIMING ÓPTIMO</BB>
        <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:12}}>
          {[
            {t:"DESAYUNO (todos los días)",items:["⚗️ Creatina 5g","🐟 Omega 3 2-3g"],c:T.blue,n:"Sin excepción, incluso sin entrenar"},
            {t:"PRE-ENTRENO 45 MIN",items:["☕ Café","🍌 Banana"],c:T.orange,n:"+3-4% rendimiento validado"},
            {t:"POST-ENTRENO ≤40 MIN",items:["🥛 Batido proteína 25-30g"],c:T.purple,n:"Ventana anabólica máxima"},
            {t:"NOCHE PRE-PARTIDO",items:["🍚 Arroz/pasta + proteína"],c:T.acc,n:"Carga glucógeno para el sábado"},
          ].map((slot,i)=>(
            <div key={i} style={{background:slot.c+"0a",borderRadius:10,padding:"10px 13px",borderLeft:`3px solid ${slot.c}44`}}>
              <MM s={9} c={slot.c} bold>{slot.t}</MM>
              <Row g={6} wrap style={{marginTop:5}}>{slot.items.map(it=><Chip key={it} c={slot.c} tiny>{it}</Chip>)}</Row>
              <div style={{marginTop:4,fontSize:11,color:T.muted}}>{slot.n}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{height:24}}/>
    </div>
  );
}

/* ─── HOME VIEW ──────────────────────────────────────────── */
function HomeView({week,history,suppLog,onSelectDay,profileName,profileEmoji}){
  const ts=td();
  const dow=new Date().getDay();
  const todayIdx={1:0,2:1,3:2,4:3,5:4,6:5,0:6}[dow]??0;
  const mainSupps=SUPPS.filter(s=>!s.optional);
  const suppDone=mainSupps.filter(s=>suppLog[ts]?.[s.id]?.taken).length;
  const allDone=suppDone===mainSupps.length;
  const prs={};history.forEach(h=>{if(!prs[h.liftKey]||h.maxWeight>prs[h.liftKey].weight)prs[h.liftKey]={weight:h.maxWeight,name:h.liftName,unit:h.unit};});
  const weekVol=Array.from({length:7}).map((_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const k=d.toISOString().split("T")[0];const vol=history.filter(h=>h.date===k).reduce((a,h)=>a+h.totalVolume,0);return{label:["L","M","X","J","V","S","D"][i],vol,key:k};});
  const maxVol=Math.max(...weekVol.map(w=>w.vol),1);
  const todayDay=week[todayIdx];
  const configuredDays=week.filter(d=>d.exercises.length>0).length;
  const allDates=[...new Set(history.map(h=>h.date))].sort().reverse();
  let streak=0;const base=new Date();
  for(let i=0;i<60;i++){const d=new Date(base);d.setDate(base.getDate()-i);const k=d.toISOString().split("T")[0];if(allDates.includes(k))streak++;else if(i>0)break;}

  return(
    <div>
      {/* Hero */}
      <div style={{padding:"22px 20px 20px",background:`linear-gradient(145deg,#0c1400,${T.bg} 60%)`,borderBottom:`1px solid ${T.border}`,position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-70,right:-50,width:220,height:220,borderRadius:"50%",background:`radial-gradient(circle,${T.acc}0b,transparent 70%)`,pointerEvents:"none"}}/>
        <Row j="space-between" a="flex-start">
          <div>
            <Row g={10} style={{marginBottom:8}}>
              <span style={{fontSize:32,lineHeight:1}}>{profileEmoji}</span>
              <BB s={36} style={{lineHeight:1}}>{(profileName||"").toUpperCase()}</BB>
            </Row>
            <Row g={6} wrap>
              {configuredDays>0?<Chip c={T.acc}>{configuredDays}/7 días</Chip>:<Chip c={T.orange}>Plan en blanco</Chip>}
              <Chip c={T.muted}>{history.length} registros</Chip>
              {streak>0&&<Chip c={T.orange}>🔥 {streak}d racha</Chip>}
            </Row>
          </div>
          <div style={{textAlign:"right"}}>
            <BB s={11} c={T.muted} ls="0.14em">SEMANA</BB>
            <div><BB s={24} c={T.acc}>{weekVol.reduce((a,w)=>a+w.vol,0)>0?`${(weekVol.reduce((a,w)=>a+w.vol,0)/1000).toFixed(1)}k`:"0"}</BB><MM s={11} c={T.muted}> kg vol.</MM></div>
          </div>
        </Row>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:16}}>
          {[{l:"SESIONES",v:history.filter(h=>(new Date()-new Date(h.date))<7*864e5).length,c:T.acc},
            {l:"PRs",v:Object.keys(prs).length,c:T.gold},
            {l:"SUPLS HOY",v:`${suppDone}/${mainSupps.length}`,c:allDone?T.green:T.orange}].map((s,i)=>(
            <div key={i} style={{background:T.dim,borderRadius:12,padding:"12px 8px",textAlign:"center",border:`1px solid ${s.c}16`}}>
              <BB s={26} c={s.c}>{s.v}</BB><div style={{marginTop:1}}><MM s={8}>{s.l}</MM></div>
            </div>
          ))}
        </div>
      </div>

      {/* Today CTA */}
      <div style={{padding:"16px 20px 0"}}>
        <MM s={9} c={T.muted}>HOY — {["LUNES","MARTES","MIÉRCOLES","JUEVES","VIERNES","SÁBADO","DOMINGO"][todayIdx]}</MM>
        <div onClick={()=>onSelectDay(todayIdx)} className="tap"
          style={{marginTop:8,background:`linear-gradient(135deg,${todayDay.color}10,transparent)`,border:`1px solid ${todayDay.color}40`,borderRadius:16,padding:"16px 18px",cursor:"pointer",position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",top:-10,right:-8,fontFamily:"'Bebas Neue'",fontSize:80,color:todayDay.color+"06",lineHeight:1,pointerEvents:"none"}}>{todayDay.day}</div>
          <Row g={10} style={{marginBottom:7}}>
            <span style={{fontSize:24}}>{todayDay.icon}</span>
            <div><BB s={20} c={todayDay.color}>{todayDay.label}</BB><div style={{marginTop:1}}><MM s={10}>{todayDay.goal}</MM></div></div>
          </Row>
          <Row g={8} wrap>
            <Chip c={todayDay.color} tiny>⏱ {todayDay.duration}</Chip>
            <Chip c={T.acc} tiny>Abrir sesión →</Chip>
          </Row>
        </div>
      </div>

      {/* Supp reminder */}
      <div style={{padding:"12px 20px 0"}}>
        {!allDone?(
          <div style={{background:T.orange+"0a",border:`1px solid ${T.orange}20`,borderRadius:12,padding:"11px 14px"}}>
            <Row g={8}><span style={{fontSize:16}}>⚠️</span>
              <div><div style={{fontSize:12,fontWeight:700,color:T.orange}}>Suplementos pendientes</div>
                <div style={{fontSize:11,color:T.muted,marginTop:2}}>{mainSupps.filter(s=>!suppLog[ts]?.[s.id]?.taken).map(s=>`${s.icon} ${s.name}`).join("  ·  ")}</div>
              </div>
            </Row>
          </div>
        ):(
          <div style={{background:T.green+"08",border:`1px solid ${T.green}1a`,borderRadius:12,padding:"11px 14px"}}>
            <Row g={8}><span style={{fontSize:16}}>✅</span><div style={{fontSize:12,fontWeight:700,color:T.green}}>Suplementos del día completos 💪</div></Row>
          </div>
        )}
      </div>

      {/* Week plan */}
      <div style={{padding:"16px 20px 0"}}>
        <MM s={9} c={T.muted}>PLAN SEMANAL</MM>
        <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:10}}>
          {week.map((d,i)=>{
            const isToday=i===todayIdx;
            return(
              <div key={i} onClick={()=>onSelectDay(i)} className="tap"
                style={{background:isToday?d.color+"10":T.card,border:`1px solid ${isToday?d.color+"50":T.border}`,borderRadius:12,padding:"12px 16px",cursor:"pointer",display:"flex",alignItems:"center",gap:12,position:"relative",overflow:"hidden"}}>
                {isToday&&<div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:d.color}}/>}
                <span style={{fontSize:20,flexShrink:0}}>{d.icon}</span>
                <div style={{flex:1}}>
                  <Row g={8} wrap style={{marginBottom:2}}>
                    <span style={{fontSize:13,fontWeight:600,color:isToday?T.text:T.muted}}>{d.day} — {d.label}</span>
                    {isToday&&<Chip c={d.color} tiny>HOY</Chip>}
                  </Row>
                  <MM s={10} c={T.muted}>{d.goal} · {d.exercises.length} ejercicios</MM>
                </div>
                <span style={{color:T.muted,fontSize:18}}>›</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Volume mini chart */}
      <div style={{padding:"14px 20px 0"}}>
        <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:"16px 14px"}}>
          <Row j="space-between" style={{marginBottom:12}}>
            <BB s={12} c={T.text} ls="0.1em">VOLUMEN SEMANAL</BB>
            <MM s={10} c={T.acc}>{weekVol.reduce((a,w)=>a+w.vol,0).toLocaleString()} kg</MM>
          </Row>
          <BarChart days={weekVol} maxVal={maxVol} today={ts}/>
        </div>
      </div>

      {/* PRs */}
      {Object.keys(prs).length>0&&(
        <div style={{padding:"14px 20px 24px"}}>
          <MM s={9} c={T.gold}>🏆 MIS RÉCORDS</MM>
          <div style={{display:"flex",gap:8,marginTop:8,overflowX:"auto",paddingBottom:4}}>
            {Object.entries(prs).map(([key,pr])=>{
              const m=LIFT_META[key];const isBJ=key==="boxjump";
              return(
                <div key={key} style={{background:T.gold+"08",border:`1px solid ${T.gold}20`,borderRadius:12,padding:"11px 13px",minWidth:94,flexShrink:0,textAlign:"center"}}>
                  <div style={{fontSize:16,marginBottom:3}}>{m?.icon||"🏋️"}</div>
                  <MM s={8} c={T.muted}>{pr.name?.split(" ").slice(0,2).join(" ")}</MM>
                  <div style={{marginTop:3}}><BB s={22} c={isBJ?T.orange:T.gold}>{pr.weight}</BB><MM s={9} c={T.muted}> {pr.unit||"kg"}</MM></div>
                  {isBJ&&<MM s={8} c={T.orange}>altura cm</MM>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── PROFILE SWITCHER ───────────────────────────────────── */
const EMOJIS=["⚽","🌟","💪","🏃","🤸","🦵","🧠","🏋️","🔥","👤","🎯","🦁"];
function ProfileSwitcher({profiles,activeId,onSwitch,onAdd,onDelete,onClose}){
  const[adding,setAdding]=useState(false);
  const[name,setName]=useState("");
  const[emoji,setEmoji]=useState("👤");
  function create(){if(!name.trim())return;onAdd(name.trim(),emoji);setName("");setAdding(false);}
  return(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"#000000e8",zIndex:700,display:"flex",alignItems:"flex-end"}}>
      <div onClick={e=>e.stopPropagation()} className="up" style={{background:T.surf,borderRadius:"22px 22px 0 0",padding:"22px 20px 40px",width:"100%",maxWidth:480,margin:"0 auto",border:`1px solid ${T.borderB}`}}>
        <Row j="space-between" style={{marginBottom:18}}>
          <BB s={18} c={T.acc} ls="0.08em">PERFILES</BB>
          <button onClick={onClose} style={{background:"none",border:"none",color:T.muted,fontSize:22,cursor:"pointer"}}>×</button>
        </Row>
        <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:14}}>
          {profiles.map(p=>{
            const isActive=p.id===activeId;
            return(
              <div key={p.id} style={{display:"flex",alignItems:"center",gap:12,background:isActive?T.acc+"14":T.card,border:`1px solid ${isActive?T.acc+"55":T.border}`,borderRadius:14,padding:"13px 16px"}}>
                <div style={{fontSize:28}}>{p.emoji}</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:15,fontWeight:700,color:isActive?T.acc:T.text}}>{p.name}</div>
                  <MM s={10}>{p.history?.length||0} registros · {p.week?.filter(d=>d.exercises.length>0).length||0}/7 días</MM>
                </div>
                {isActive?(
                  <Chip c={T.acc} tiny>ACTIVO</Chip>
                ):(
                  <Row g={8}>
                    <button onClick={()=>onSwitch(p.id)} className="tap"
                      style={{background:T.acc,color:T.bg,border:"none",borderRadius:9,padding:"7px 14px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                      Usar
                    </button>
                    <button onClick={()=>onDelete(p.id)} className="tap"
                      style={{background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:18}}>×</button>
                  </Row>
                )}
              </div>
            );
          })}
        </div>
        {!adding?(
          <button onClick={()=>setAdding(true)} className="tap"
            style={{width:"100%",background:T.green+"14",border:`1px solid ${T.green}28`,borderRadius:12,padding:"13px",color:T.green,fontSize:13,fontWeight:700,cursor:"pointer"}}>
            + Agregar perfil nuevo
          </button>
        ):(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <BB s={13} c={T.green}>NUEVO PERFIL</BB>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {EMOJIS.map(e=>(
                <button key={e} onClick={()=>setEmoji(e)} className="tap"
                  style={{fontSize:22,padding:"7px 9px",borderRadius:9,background:emoji===e?T.acc+"22":T.card,border:`1px solid ${emoji===e?T.acc:T.border}`,cursor:"pointer"}}>
                  {e}
                </button>
              ))}
            </div>
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="Nombre (ej: Silvia)"
              style={{...INP({fontSize:15})}}/>
            <Row g={8}>
              <button onClick={()=>setAdding(false)} className="tap"
                style={{flex:1,background:T.card,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px",color:T.muted,fontSize:13,fontWeight:600,cursor:"pointer"}}>
                Cancelar
              </button>
              <button onClick={create} className="tap"
                style={{flex:2,background:name.trim()?T.green:T.dim,color:name.trim()?T.bg:T.muted,border:"none",borderRadius:10,padding:"12px",fontFamily:"'Bebas Neue'",fontSize:18,cursor:name.trim()?"pointer":"not-allowed"}}>
                CREAR
              </button>
            </Row>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── TABS ───────────────────────────────────────────────── */
const TABS=[
  {id:"home",    label:"INICIO",  icon:"⚡"},
  {id:"session", label:"SESIÓN",  icon:"📋"},
  {id:"tracker", label:"TRACKER", icon:"📈"},
  {id:"hist",    label:"HISTORIAL",icon:"📊"},
  {id:"supps",   label:"SUPLS",   icon:"💊"},
];

const mkProfile=(id,name,emoji,week)=>({
  id,name,emoji,
  week:(week||EMPTY_WEEK).map(d=>({...d,exercises:(d.exercises||[]).map(e=>({...e,id:uid()}))})),
  history:[],suppLog:{},bodyLog:[],
});

/* ─── MAIN APP ───────────────────────────────────────────── */
/* ─── EXCEL EXPORT ───────────────────────────────────────── */
function exportToExcel(profiles){
  const rows=[];
  rows.push(["TRACKFIT ULTIMATE — EXPORTACIÓN COMPLETA"]);
  rows.push(["Fecha: "+new Date().toLocaleDateString("es-AR")]);
  rows.push([]);
  profiles.forEach(p=>{
    rows.push(["PERFIL: "+p.name+" "+p.emoji]);
    rows.push([]);
    if(p.history.length>0){
      rows.push(["── HISTORIAL ──"]);
      rows.push(["Fecha","Ejercicio","S1 reps","S1 peso","S2 reps","S2 peso","S3 reps","S3 peso","S4 reps","S4 peso","Máximo","Volumen","Unidad","Notas"]);
      [...p.history].sort((a,b)=>a.date.localeCompare(b.date)).forEach(h=>{
        const row=[h.date,h.liftName];
        for(let i=0;i<4;i++){row.push(h.sets[i]?.reps||"");row.push(h.sets[i]?.weight||"");}
        row.push(h.maxWeight,h.totalVolume,h.unit||"kg",h.notes||"");
        rows.push(row);
      });
      rows.push([]);
    }
    const prs={};
    p.history.forEach(h=>{if(!prs[h.liftKey]||h.maxWeight>prs[h.liftKey].weight)prs[h.liftKey]={weight:h.maxWeight,date:h.date,name:h.liftName,unit:h.unit||"kg"};});
    if(Object.keys(prs).length>0){
      rows.push(["── RÉCORDS PERSONALES ──"]);
      rows.push(["Ejercicio","PR","Unidad","Fecha"]);
      Object.values(prs).forEach(pr=>rows.push([pr.name,pr.weight,pr.unit,pr.date]));
      rows.push([]);
    }
    if(p.bodyLog&&p.bodyLog.length>0){
      rows.push(["── PESO CORPORAL ──"]);
      rows.push(["Fecha","Peso (kg)","Nota"]);
      [...p.bodyLog].sort((a,b)=>a.date.localeCompare(b.date)).forEach(b=>rows.push([b.date,b.weight,b.note||""]));
      rows.push([]);
    }
    const suppDates=Object.keys(p.suppLog||{}).sort();
    if(suppDates.length>0){
      rows.push(["── SUPLEMENTOS ──"]);
      rows.push(["Fecha","Creatina","Omega 3","Proteína"]);
      suppDates.forEach(date=>{
        const dl=p.suppLog[date]||{};
        rows.push([date,dl.creatine?.taken?"SI":"NO",dl.omega3?.taken?"SI":"NO",dl.protein?.taken?"SI":"NO"]);
      });
      rows.push([]);
    }
    rows.push(["═══════════════════"]);rows.push([]);
  });
  const csv=rows.map(r=>r.map(cell=>{const s=String(cell).replace(/"/g,'""'  );return s.includes(",")||s.includes("\n")||s.includes('"')?\`"${s}"\`:s;}).join(",")).join("\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url;a.download="TrackFit_"+new Date().toISOString().split("T")[0]+".csv";
  document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);
}

/* ─── LOCAL STORAGE ──────────────────────────────────────── */
const SK="trackfit_v1";

const sanitize=(obj)=>{
  if(obj===null||obj===undefined) return null;
  if(typeof obj==="string") return obj;
  if(typeof obj==="number"||typeof obj==="boolean") return obj;
  if(Array.isArray(obj)) return obj.map(sanitize).filter(x=>x!==undefined);
  if(typeof obj==="object"){
    const clean={};
    for(const[k,v] of Object.entries(obj)){
      if(v!==undefined) clean[k]=sanitize(v);
    }
    return clean;
  }
  return obj;
};

const loadLS=()=>{
  try{
    const r=localStorage.getItem(SK);
    if(!r) return null;
    return JSON.parse(r);
  }catch(e){
    console.warn("loadLS error:",e);
    try{localStorage.removeItem(SK);}catch{}
    return null;
  }
};

const saveLS=(d)=>{
  try{
    const clean=sanitize(d);
    localStorage.setItem(SK,JSON.stringify(clean));
  }catch(e){
    console.warn("saveLS error:",e);
    try{
      const minimal=sanitize({
        activeId:d.activeId,
        profiles:(d.profiles||[]).map(p=>({
          id:p.id,name:p.name,emoji:p.emoji,
          history:p.history||[],
          suppLog:p.suppLog||{},
          bodyLog:p.bodyLog||[],
          week:(p.week||[]).map(day=>({
            ...day,
            exercises:(day.exercises||[]).map(ex=>({
              ...ex,
              tip:(ex.tip||"").slice(0,200),
              link:(ex.link||"")
            }))
          }))
        }))
      });
      localStorage.setItem(SK,JSON.stringify(minimal));
    }catch(e2){console.warn("saveLS fallback:",e2);}
  }
};

/* ─── MAIN APP ───────────────────────────────────────────── */
function ErrorBoundary({children}){
  const[err,setErr]=useState(null);
  useEffect(()=>{
    const handler=(e)=>{
      console.error("App error:",e.error);
      setErr(e.error?.message||"Error desconocido");
    };
    window.addEventListener("error",handler);
    return()=>window.removeEventListener("error",handler);
  },[]);
  if(err) return(
    <div style={{minHeight:"100vh",background:"#070709",color:"#F0F0FF",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,fontFamily:"Inter,sans-serif"}}>
      <div style={{fontSize:40,marginBottom:16}}>⚠️</div>
      <div style={{fontFamily:"'Bebas Neue'",fontSize:24,color:"#C8FF00",marginBottom:8}}>ERROR DETECTADO</div>
      <div style={{fontSize:12,color:"#444",marginBottom:24,textAlign:"center",lineHeight:1.6}}>{err}</div>
      <button onClick={()=>{setErr(null);try{localStorage.removeItem("trackfit_v1");}catch{}window.location.reload();}}
        style={{background:"#C8FF00",color:"#070709",border:"none",borderRadius:12,padding:"14px 28px",fontFamily:"'Bebas Neue'",fontSize:18,cursor:"pointer"}}>
        REINICIAR APP
      </button>
      <div style={{marginTop:12,fontSize:11,color:"#333"}}>Tus datos del historial pueden recuperarse si no limpiás el storage</div>
    </div>
  );
  return children;
}

export default function App(){
  boot();
  const[profiles,setProfiles]=useState(()=>{
    const s=loadLS();
    if(s?.profiles?.length>0) return s.profiles;
    return[mkProfile("tito","Tito","⚽",DEFAULT_WEEK),mkProfile("silvia","Silvia","🌟",DEFAULT_WEEK)];
  });
  const[activeId,setActiveId]=useState(()=>{const s=loadLS();return s?.activeId||"tito";});
  const[tab,setTab]=useState("home");
  const[tabKey,setTabKey]=useState(0);
  const[selectedIdx,setSelectedIdx]=useState(0);
  const[showProfiles,setShowProfiles]=useState(false);
  const[showExport,setShowExport]=useState(false);
  const[exportDone,setExportDone]=useState(false);
  const[saveFlash,setSaveFlash]=useState(false);

  useEffect(()=>{
    saveLS({profiles,activeId});
    setSaveFlash(true);
    const t=setTimeout(()=>setSaveFlash(false),900);
    return()=>clearTimeout(t);
  },[profiles,activeId]);

  const active=profiles.find(p=>p.id===activeId)||profiles[0];
  const upd=(field,val)=>setProfiles(ps=>ps.map(p=>p.id===activeId?{...p,[field]:typeof val==="function"?val(p[field]):val}:p));
  const setWeek=fn=>upd("week",fn);
  const setHistory=fn=>upd("history",fn);
  const setSuppLog=fn=>upd("suppLog",fn);
  const setBodyLog=fn=>upd("bodyLog",fn);
  const go=id=>{setTab(id);setTabKey(k=>k+1);};
  const openDay=idx=>{setSelectedIdx(idx);go("session");};
  const updateDay=updated=>setWeek(w=>w.map((d,i)=>i===selectedIdx?updated:d));

  function addProfile(name,emoji){
    const id=uid();
    setProfiles(ps=>[...ps,mkProfile(id,name,emoji,DEFAULT_WEEK)]);
    setActiveId(id);setShowProfiles(false);go("home");
  }
  function deleteProfile(id){
    if(profiles.length<=1) return;
    setProfiles(ps=>ps.filter(p=>p.id!==id));
    if(activeId===id) setActiveId(profiles.find(p=>p.id!==id)?.id||"");
  }
  function switchProfile(id){setActiveId(id);setShowProfiles(false);go("home");}

  function handleExport(){
    exportToExcel(profiles);
    setExportDone(true);
    setTimeout(()=>{setExportDone(false);setShowExport(false);},2000);
  }
  function clearAllData(){
    if(!window.confirm("¿Borrar TODOS los datos de todos los perfiles? No se puede deshacer.")) return;
    localStorage.removeItem(SK);
    setProfiles([mkProfile("tito","Tito","⚽",DEFAULT_WEEK),mkProfile("silvia","Silvia","🌟",DEFAULT_WEEK)]);
    setActiveId("tito");setShowExport(false);
  }

  return(
    <ErrorBoundary>
    <div style={{minHeight:"100vh",background:T.bg,color:T.text,fontFamily:"'Inter',sans-serif",display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto"}}>

      {/* Top bar */}
      <div style={{padding:"11px 18px 10px",background:T.surf,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,zIndex:100}}>
        <Row g={8}>
          <BB s={21} ls="0.06em">TRACK<span style={{color:T.acc}}>FIT</span></BB>
          <MM s={9} c={T.muted}>ULTIMATE</MM>
          {saveFlash&&<div style={{width:6,height:6,borderRadius:"50%",background:T.green,boxShadow:`0 0 8px ${T.green}`}}/>}
        </Row>
        <Row g={8}>
          <button onClick={()=>setShowExport(true)} className="tap"
            style={{background:T.green+"18",border:`1px solid ${T.green}30`,borderRadius:9,padding:"6px 11px",color:T.green,fontSize:11,fontWeight:700,cursor:"pointer"}}>
            📊 XLS
          </button>
          <button onClick={()=>setShowProfiles(true)} className="tap"
            style={{display:"flex",alignItems:"center",gap:7,background:T.card,border:`1px solid ${T.borderB}`,borderRadius:11,padding:"6px 11px",cursor:"pointer"}}>
            <span style={{fontSize:18}}>{active.emoji}</span>
            <div style={{textAlign:"left"}}>
              <div style={{fontSize:12,fontWeight:700,color:T.text,lineHeight:1}}>{active.name}</div>
              <MM s={8}>cambiar ▾</MM>
            </div>
          </button>
        </Row>
      </div>

      {/* Session day strip */}
      {tab==="session"&&(
        <div style={{background:T.surf,borderBottom:`1px solid ${T.border}`,padding:"7px 14px",overflowX:"auto",display:"flex",gap:5,WebkitOverflowScrolling:"touch"}}>
          {active.week.map((d,i)=>(
            <button key={i} onClick={()=>setSelectedIdx(i)} className="tap"
              style={{background:selectedIdx===i?d.color+"22":T.card,border:`1px solid ${selectedIdx===i?d.color:T.border}`,borderRadius:9,padding:"7px 13px",color:selectedIdx===i?d.color:T.muted,fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
              {d.icon} {d.day}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div key={`${activeId}-${tabKey}`} className="up" style={{flex:1,overflowY:"auto",paddingBottom:80}}>
        {tab==="home"   &&<HomeView week={active.week} history={active.history} suppLog={active.suppLog} onSelectDay={openDay} profileName={active.name} profileEmoji={active.emoji}/>}
        {tab==="session"&&<SessionView day={active.week[selectedIdx]} setDay={updateDay} history={active.history} setHistory={setHistory}/>}
        {tab==="tracker"&&<TrackerView history={active.history} bodyLog={active.bodyLog} setBodyLog={setBodyLog} profileName={active.name}/>}
        {tab==="hist"   &&<HistoryView history={active.history} setHistory={setHistory}/>}
        {tab==="supps"  &&<SuppsView suppLog={active.suppLog} setSuppLog={setSuppLog}/>}
      </div>

      {/* Bottom nav */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,background:T.surf+"f4",backdropFilter:"blur(24px)",borderTop:`1px solid ${T.border}`,display:"flex",paddingBottom:10}}>
        {TABS.map(t=>{
          const isActive=tab===t.id;
          return(
            <button key={t.id} onClick={()=>go(t.id)} className="tap"
              style={{flex:1,background:"none",border:"none",cursor:"pointer",padding:"12px 4px 6px",display:"flex",flexDirection:"column",alignItems:"center",gap:3,position:"relative"}}>
              {isActive&&<div style={{position:"absolute",top:0,left:"50%",transform:"translateX(-50%)",width:28,height:2,background:T.acc,borderRadius:"0 0 3px 3px"}}/>}
              <span style={{fontSize:17}}>{t.icon}</span>
              <BB s={9} c={isActive?T.acc:T.muted} ls="0.12em">{t.label}</BB>
            </button>
          );
        })}
      </div>

      {/* Profiles modal */}
      {showProfiles&&<ProfileSwitcher profiles={profiles} activeId={activeId} onSwitch={switchProfile} onAdd={addProfile} onDelete={deleteProfile} onClose={()=>setShowProfiles(false)}/>}

      {/* Export modal */}
      {showExport&&(
        <div onClick={()=>setShowExport(false)} style={{position:"fixed",inset:0,background:"#000000e0",zIndex:700,display:"flex",alignItems:"flex-end"}}>
          <div onClick={e=>e.stopPropagation()} className="up" style={{background:T.surf,borderRadius:"22px 22px 0 0",padding:"24px 20px 40px",width:"100%",maxWidth:480,margin:"0 auto",border:`1px solid ${T.borderB}`}}>
            <Row j="space-between" style={{marginBottom:18}}>
              <BB s={18} c={T.green} ls="0.08em">EXPORTAR DATOS</BB>
              <button onClick={()=>setShowExport(false)} style={{background:"none",border:"none",color:T.muted,fontSize:22,cursor:"pointer"}}>×</button>
            </Row>
            <div style={{background:T.green+"0a",border:`1px solid ${T.green}22`,borderRadius:12,padding:"14px 16px",marginBottom:14}}>
              <MM s={9} c={T.green} bold>📊 INCLUYE</MM>
              <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:10}}>
                {[["📋","Historial completo","Fecha, ejercicio, series, reps, pesos"],["🏆","Récords personales","PR de cada ejercicio"],["⚖️","Peso corporal","Todos los registros"],["💊","Suplementos","Adherencia diaria"],["👥","Todos los perfiles","Tito y Silvia separados"]].map(([icon,title,desc])=>(
                  <div key={title} style={{display:"flex",gap:10,alignItems:"flex-start"}}>
                    <span style={{fontSize:16,flexShrink:0}}>{icon}</span>
                    <div><div style={{fontSize:12,fontWeight:600,color:T.text}}>{title}</div><div style={{fontSize:11,color:T.muted}}>{desc}</div></div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{background:T.blue+"0a",border:`1px solid ${T.blue}22`,borderRadius:12,padding:"12px 14px",marginBottom:16}}>
              <MM s={9} c={T.blue} bold>💡 FORMATO .CSV</MM>
              <div style={{fontSize:12,color:T.muted,marginTop:5,lineHeight:1.6}}>Abrilo directo en <strong style={{color:T.text}}>Excel</strong>, <strong style={{color:T.text}}>Google Sheets</strong> o <strong style={{color:T.text}}>Numbers</strong>. Compatible con todas las versiones.</div>
            </div>
            <div style={{background:T.dim,borderRadius:12,padding:"11px 14px",marginBottom:14}}>
              <Row j="space-between">
                <MM s={10}>Guardado local (localStorage)</MM>
                <MM s={10} c={T.green} bold>✓ Activo</MM>
              </Row>
              <div style={{fontSize:11,color:T.muted,marginTop:4}}>Los datos no se pierden al cerrar la app.</div>
            </div>
            <button onClick={handleExport} className="tap"
              style={{width:"100%",background:exportDone?T.green:T.acc,color:T.bg,border:"none",borderRadius:14,padding:"16px",fontFamily:"'Bebas Neue'",fontSize:20,letterSpacing:"0.08em",cursor:"pointer",boxShadow:`0 4px 20px ${T.acc}33`,marginBottom:10,transition:"background .3s"}}>
              {exportDone?"✓ DESCARGANDO...":"📊 DESCARGAR EXCEL / CSV"}
            </button>
            <button onClick={clearAllData} className="tap"
              style={{width:"100%",background:"transparent",border:`1px solid ${T.red}30`,borderRadius:12,padding:"11px",color:T.red,fontSize:12,fontWeight:600,cursor:"pointer"}}>
              🗑 Borrar todos los datos
            </button>
          </div>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}
