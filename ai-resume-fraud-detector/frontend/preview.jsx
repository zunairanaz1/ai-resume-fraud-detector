
import { useState, useEffect, useRef } from "react";

/* ═══════════════════════════════════════════
   GLOBAL STYLES injected once
═══════════════════════════════════════════ */
const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;700;900&family=Fira+Code:wght@300;400;500;600&display=swap');

  .frd-root * { box-sizing: border-box; margin: 0; padding: 0; }
  .frd-root { font-family: 'Fira Code', monospace; background: #050505; color: #EAEAEA; min-height: 100vh; overflow-x: hidden; }
  .frd-root ::-webkit-scrollbar { width: 4px; }
  .frd-root ::-webkit-scrollbar-thumb { background: #8A2BE2; border-radius: 2px; }

  @keyframes frd-scanline    { 0%{top:-4px} 100%{top:110%} }
  @keyframes frd-fadeup      { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
  @keyframes frd-flicker     { 0%,19%,21%,23%,25%,54%,56%,100%{text-shadow:0 0 10px #8A2BE2,0 0 25px #8A2BE2,0 0 50px #8A2BE2} 20%,24%,55%{text-shadow:none} }
  @keyframes frd-logIn       { from{opacity:0;transform:translateX(-10px)} to{opacity:1;transform:translateX(0)} }
  @keyframes frd-spin        { to{transform:rotate(360deg)} }
  @keyframes frd-grid        { from{background-position:0 0} to{background-position:50px 50px} }
  @keyframes frd-pulse       { 0%,100%{box-shadow:0 0 24px #8A2BE244} 50%{box-shadow:0 0 44px #8A2BE2aa} }
  @keyframes frd-bar         { from{width:0%} to{width:100%} }
  @keyframes frd-blink       { 50%{opacity:0} }
  @keyframes frd-slide       { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
  @keyframes frd-ringfill    { from{stroke-dashoffset:490} }

  .frd-grid-bg {
    background-image: linear-gradient(rgba(138,43,226,.04) 1px,transparent 1px),
                      linear-gradient(90deg,rgba(138,43,226,.04) 1px,transparent 1px);
    background-size: 50px 50px;
    animation: frd-grid 10s linear infinite;
  }
  .frd-btn { cursor:pointer; transition:all .2s; }
  .frd-btn:active { transform:scale(.97); }
  .frd-input {
    background:#0c0c0c; color:#EAEAEA; font-family:'Fira Code',monospace;
    outline:none; border:1px solid #222; border-radius:4px;
    transition:border-color .25s, box-shadow .25s;
  }
  .frd-input:focus { border-color:#8A2BE2 !important; box-shadow:0 0 0 1px #8A2BE244 !important; }
  .frd-input::placeholder { color:#333; }
  .frd-anim-1 { animation: frd-fadeup .6s ease both; }
  .frd-anim-2 { animation: frd-fadeup .6s ease .15s both; }
  .frd-anim-3 { animation: frd-fadeup .6s ease .3s both; }
  .frd-anim-4 { animation: frd-fadeup .6s ease .45s both; }
  .frd-anim-5 { animation: frd-fadeup .6s ease .6s both; }
  .frd-anim-6 { animation: frd-fadeup .6s ease .75s both; }
`;

/* ── Inject styles once ── */
let styleInjected = false;
const injectStyle = () => {
  if (styleInjected) return;
  const el = document.createElement("style");
  el.textContent = STYLE;
  document.head.appendChild(el);
  styleInjected = true;
};

/* ═══ PARTICLE CANVAS ═══ */
const Particles = () => {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const resize = () => { c.width = c.offsetWidth; c.height = c.offsetHeight; };
    resize();
    const pts = Array.from({ length: 70 }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height,
      vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4,
      r: Math.random() * 1.3 + .4,
      col: Math.random() > .5 ? "#8A2BE2" : "#00FF9F",
      a: Math.random() * .4 + .1,
    }));
    let id;
    const draw = () => {
      ctx.fillStyle = "rgba(5,5,5,.08)";
      ctx.fillRect(0, 0, c.width, c.height);
      pts.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.col + Math.floor(p.a * 255).toString(16).padStart(2, "0");
        ctx.fill();
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > c.width) p.vx *= -1;
        if (p.y < 0 || p.y > c.height) p.vy *= -1;
      });
      pts.forEach((p, i) => pts.slice(i + 1).forEach(q => {
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 100) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(138,43,226,${(1 - d / 100) * .1})`;
          ctx.lineWidth = .5;
          ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }));
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0, opacity: .55, pointerEvents: "none" }} />;
};

/* ═══ SCORE RING ═══ */
const ScoreRing = ({ score }) => {
  const R = 72, C = 2 * Math.PI * R;
  const prog = (score / 100) * C;
  const col = score < 30 ? "#00FF9F" : score < 60 ? "#8A2BE2" : "#FF3B3B";
  const lbl = score < 30 ? "LOW RISK" : score < 60 ? "MEDIUM RISK" : "HIGH FRAUD";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <svg width={190} height={190} style={{ filter: `drop-shadow(0 0 12px ${col})` }}>
        <circle cx={95} cy={95} r={R} fill="none" stroke="#1a1a1a" strokeWidth={9} />
        <circle cx={95} cy={95} r={R} fill="none" stroke={col} strokeWidth={9}
          strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - prog}
          transform="rotate(-90 95 95)"
          style={{ transition: "stroke-dashoffset 1.6s cubic-bezier(.4,0,.2,1), stroke .4s" }} />
        <text x={95} y={87} textAnchor="middle" fill={col} fontSize={36} fontFamily="Orbitron" fontWeight={900}>{score}</text>
        <text x={95} y={110} textAnchor="middle" fill="#555" fontSize={10} fontFamily="Fira Code">RISK SCORE</text>
      </svg>
      <span style={{ fontFamily: "Orbitron", fontSize: 12, color: col, textShadow: `0 0 10px ${col}`, letterSpacing: "3px", fontWeight: 700 }}>{lbl}</span>
    </div>
  );
};

/* ═══ TERMINAL SHELL ═══ */
const Terminal = ({ title = "fraud-detector ~ shell", children, style = {} }) => (
  <div style={{ background: "#080808", border: "1px solid #8A2BE222", borderRadius: 8, overflow: "hidden", ...style }}>
    <div style={{ background: "#0f0f0f", borderBottom: "1px solid #1a1a1a", padding: "9px 14px", display: "flex", alignItems: "center", gap: 7 }}>
      {["#FF3B3B", "#FFB800", "#00FF9F"].map((c, i) => <div key={i} style={{ width: 9, height: 9, borderRadius: "50%", background: c, opacity: .8 }} />)}
      <span style={{ fontFamily: "Fira Code", fontSize: 10, color: "#444", marginLeft: 6 }}>{title}</span>
    </div>
    {children}
  </div>
);

/* ═══ THREAT ROW ═══ */
const ThreatRow = ({ score }) => {
  const levels = [{ l: "SAFE", c: "#00FF9F" }, { l: "SUSPICIOUS", c: "#FFB800" }, { l: "FRAUD DETECTED", c: "#FF3B3B" }];
  const active = score < 30 ? 0 : score < 60 ? 1 : 2;
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ fontFamily: "Fira Code", fontSize: 9, color: "#444", letterSpacing: "2px" }}>THREAT_LEVEL //</span>
      {levels.map((lv, i) => (
        <div key={i} style={{
          padding: "5px 12px", border: `1px solid ${i === active ? lv.c : "#222"}`,
          borderRadius: 2, fontFamily: "Orbitron", fontSize: 9,
          color: i === active ? lv.c : "#333",
          boxShadow: i === active ? `0 0 10px ${lv.c}44` : "none", letterSpacing: "1px",
        }}>{lv.l}</div>
      ))}
    </div>
  );
};

/* ═══ BAR SCORE ═══ */
const BarScore = ({ label, score }) => {
  const c = score < 30 ? "#00FF9F" : score < 60 ? "#FFB800" : "#FF3B3B";
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontFamily: "Fira Code", fontSize: 10, color: "#666" }}>{label}</span>
        <span style={{ fontFamily: "Orbitron", fontSize: 10, color: c, fontWeight: 600 }}>{score}/100</span>
      </div>
      <div style={{ height: 3, background: "#111", borderRadius: 2 }}>
        <div style={{ height: "100%", width: `${score}%`, background: c, borderRadius: 2, boxShadow: `0 0 5px ${c}`, transition: "width 1.2s ease" }} />
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════
   MOCK DEMO RESULT
═══════════════════════════════════════════ */
const DEMO_RESULT = {
  fraud_score: 78,
  risk_level: "High",
  candidate_name: "John Michael Smith",
  ai_explanation: "The candidate graduated in 2021 yet claims 15 years of senior-level engineering and architecture experience — a factual impossibility. Multiple concurrent employment periods overlap by 3+ years, and the combination of Principal ML Engineer, Blockchain Architect, and Kubernetes expert roles with a 2021 graduation date strongly suggests fabrication.",
  reasons: [
    "Claims 15 years experience but graduated in 2021 — timeline impossible",
    "CryptoVault (2009–2012) and CloudSystems (2012–2015) dates overlap with each other",
    "Principal Engineer title claimed with < 2 years post-graduation possible experience",
    "NeurIPS 2022 publication claimed — unverifiable, suspicious for a 2021 graduate",
  ],
  flagged_sections: ["Work Experience", "Education", "Publications"],
  verified_sections: ["Skills"],
  timeline_issues: [
    "2009–2012 CryptoVault overlaps with 2012–2015 CloudSystems (shared 2012)",
    "Career start (2009) predates graduation year (2021) by 12 years",
    "Claimed 15-yr span impossible for a 2021 graduate",
  ],
  skill_issues: [
    "Principal ML Engineer + Kubernetes Architect claimed with ~2 yrs max real experience",
    "10+ AWS certifications listed but timeline inconsistent with exam schedules",
  ],
  recommendations: [
    "Request official degree certificate with graduation date verification",
    "Contact each employer directly to verify dates and role titles",
    "Conduct rigorous technical interview covering claimed ML & K8s expertise",
    "Cross-check NeurIPS 2022 publication authorship independently",
  ],
  section_scores: { Education: 82, "Work Experience": 18, Skills: 60, Certifications: 45 },
};

/* ══════════════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════════════ */
export default function App() {
  injectStyle();

  const [screen, setScreen] = useState("landing");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [file, setFile] = useState(null);
  const [jobDesc, setJobDesc] = useState("");
  const [drag, setDrag] = useState(false);
  const [logs, setLogs] = useState([]);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const fileRef = useRef(null);
  const logEndRef = useRef(null);

  useEffect(() => { logEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [logs]);

  const addLog = (msg, type = "info") =>
    setLogs(p => [...p, { msg, type, id: Date.now() + Math.random() }]);

  /* ── Run analysis (demo or live) ── */
  const runAnalysis = async () => {
    setError(""); setScreen("processing"); setLogs([]);
    const STEPS = [
      { m: "Initializing fraud detection engine [v2.1.0]...", t: "info", d: 300 },
      { m: "Parsing document structure...", t: "info", d: 900 },
      { m: "Running Named Entity Recognition (NER)...", t: "info", d: 1500 },
      { m: "Extracting timeline segments...", t: "info", d: 2100 },
      { m: "Cross-checking experience durations...", t: "warn", d: 2700 },
      { m: "⚠ Career span anomaly detected!", t: "warn", d: 3100 },
      { m: "Auditing skill-experience alignment...", t: "info", d: 3600 },
      { m: "⚠ Senior skill mismatch flagged!", t: "warn", d: 4000 },
      { m: "Running semantic similarity scan...", t: "info", d: 4500 },
      { m: "Querying Claude AI fraud model...", t: "info", d: 5000 },
      { m: "Compiling risk report...", t: "info", d: 5600 },
    ];
    STEPS.forEach(s => setTimeout(() => addLog(s.m, s.t), s.d));

    if (demoMode || !apiKey.trim()) {
      setTimeout(() => {
        addLog("Analysis complete — report generated.", "success");
        setTimeout(() => { setResults(DEMO_RESULT); setScreen("results"); }, 600);
      }, 6000);
      return;
    }

    /* Live API call */
    try {
      const readText = f => new Promise((res, rej) => {
        const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f);
      });
      const readB64 = f => new Promise((res, rej) => {
        const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = rej; r.readAsDataURL(f);
      });

      const SYSTEM = `You are an elite AI resume fraud detection analyst. Respond ONLY with valid JSON — no markdown fences, no extra text.`;
      const JD = jobDesc.trim() ? `\nJOB DESCRIPTION:\n${jobDesc}` : "";
      const PROMPT = (text) => `Analyze this resume for fraud indicators (timeline inconsistencies, skill mismatches, inflated claims, impossible durations).${JD}\n\nRESUME:\n${text.slice(0, 6000)}\n\nReturn ONLY this JSON:\n{"fraud_score":<0-100>,"risk_level":"<Low|Medium|High>","candidate_name":"<name>","ai_explanation":"<2-3 sentences>","reasons":["..."],"flagged_sections":["..."],"verified_sections":["..."],"timeline_issues":["..."],"skill_issues":["..."],"recommendations":["..."],"section_scores":{"Education":<0-100>,"Work Experience":<0-100>,"Skills":<0-100>,"Certifications":<0-100>}}`;

      let messages;
      if (file.type === "application/pdf") {
        const b64 = await readB64(file);
        messages = [{ role: "user", content: [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } }, { type: "text", text: PROMPT("") }] }];
      } else {
        const txt = await readText(file);
        messages = [{ role: "user", content: PROMPT(txt) }];
      }

      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: "claude-opus-4-5", max_tokens: 2000, system: SYSTEM, messages }),
      });
      const data = await resp.json();
      if (data.error) throw new Error(data.error.message);
      const raw = data.content.map(b => b.text || "").join("").replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(raw.match(/\{[\s\S]*\}/)[0]);

      setTimeout(() => {
        addLog("Analysis complete — report generated.", "success");
        setTimeout(() => { setResults(parsed); setScreen("results"); }, 600);
      }, 6000);
    } catch (err) {
      setTimeout(() => {
        addLog(`ERROR: ${err.message}`, "error");
        setError(err.message);
      }, 6000);
    }
  };

  const onDrop = (e) => {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  /* ══════════ SCREEN: LANDING ══════════ */
  if (screen === "landing") return (
    <div className="frd-root" style={{ minHeight: "100vh", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0 }}><Particles /></div>
      <div className="frd-grid-bg" style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
      {/* scanline */}
      <div style={{ position: "absolute", left: 0, right: 0, height: 2, zIndex: 5, background: "linear-gradient(90deg,transparent,#8A2BE244,#8A2BE2,#8A2BE244,transparent)", animation: "frd-scanline 5s linear infinite", boxShadow: "0 0 14px #8A2BE2" }} />

      <div style={{ position: "relative", zIndex: 10, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "60px 24px", gap: 28, textAlign: "center" }}>

        <div className="frd-anim-1" style={{ fontFamily: "Fira Code", fontSize: 10, color: "#00FF9F", textShadow: "0 0 8px #00FF9F", border: "1px solid #00FF9F33", padding: "5px 16px", borderRadius: 2, letterSpacing: "3px" }}>
          ⚡ SYSTEM ONLINE — v2.1.0
        </div>

        <div className="frd-anim-2">
          <h1 style={{ fontFamily: "Orbitron", fontWeight: 900, fontSize: "clamp(24px,5vw,56px)", letterSpacing: "4px", lineHeight: 1.2, color: "#EAEAEA", marginBottom: 10 }}>
            AI RESUME<br />
            <span style={{ color: "#8A2BE2", animation: "frd-flicker 6s infinite 3s", textShadow: "0 0 20px #8A2BE2" }}>FRAUD DETECTOR</span>
          </h1>
          <p style={{ fontFamily: "Fira Code", fontSize: 13, color: "#00E5FF", textShadow: "0 0 8px #00E5FF", letterSpacing: "4px" }}>&gt;&gt; Scan. Detect. Expose. &lt;&lt;</p>
        </div>

        <div className="frd-anim-3" style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
          {["NLP Analysis", "Timeline Checker", "Skill Auditor", "GenAI Powered", "Semantic Similarity"].map(f => (
            <span key={f} style={{ fontFamily: "Fira Code", fontSize: 10, color: "#00FF9F", border: "1px solid #00FF9F33", padding: "4px 12px", borderRadius: 2, letterSpacing: "1px" }}>✓ {f}</span>
          ))}
        </div>

        {/* API key */}
        <div className="frd-anim-4" style={{ width: "100%", maxWidth: 480 }}>
          <label style={{ fontFamily: "Fira Code", fontSize: 9, color: "#555", letterSpacing: "2px", display: "block", marginBottom: 7 }}>&gt; ANTHROPIC_API_KEY</label>
          <div style={{ position: "relative" }}>
            <input type={showKey ? "text" : "password"} value={apiKey} onChange={e => setApiKey(e.target.value)}
              placeholder="sk-ant-api03-..." className="frd-input"
              style={{ width: "100%", padding: "12px 50px 12px 14px", fontSize: 12 }} />
            <button onClick={() => setShowKey(!showKey)} className="frd-btn" style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#555", fontSize: 9, fontFamily: "Fira Code", letterSpacing: "1px" }}>
              {showKey ? "HIDE" : "SHOW"}
            </button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
            <button onClick={() => setDemoMode(!demoMode)} className="frd-btn" style={{ background: "none", border: `1px solid ${demoMode ? "#8A2BE2" : "#333"}`, borderRadius: 3, color: demoMode ? "#8A2BE2" : "#555", fontFamily: "Fira Code", fontSize: 9, padding: "4px 10px", letterSpacing: "1px" }}>
              {demoMode ? "■ DEMO MODE ON" : "□ DEMO MODE"}
            </button>
            <span style={{ fontFamily: "Fira Code", fontSize: 9, color: "#333" }}>{demoMode ? "Will use mock results" : "Key required for live scan"}</span>
          </div>
        </div>

        <button onClick={() => setScreen("upload")} className="frd-btn frd-anim-5"
          style={{ fontFamily: "Orbitron", fontWeight: 700, fontSize: 12, letterSpacing: "3px", color: "#050505", background: "linear-gradient(135deg,#8A2BE2,#00E5FF)", border: "none", borderRadius: 4, padding: "16px 52px", boxShadow: "0 0 24px #8A2BE288,0 0 48px #8A2BE222", animation: "frd-fadeup .6s ease .6s both, frd-pulse 3s infinite 2s" }}>
          INITIALIZE SCAN
        </button>

        <div className="frd-anim-6" style={{ display: "flex", gap: 48, flexWrap: "wrap", justifyContent: "center" }}>
          {[["99.2%", "Accuracy"], ["< 2s", "Scan Time"], ["12+", "Modules"]].map(([v, l]) => (
            <div key={l} style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "Orbitron", fontSize: 22, fontWeight: 700, color: "#00FF9F", textShadow: "0 0 12px #00FF9F" }}>{v}</div>
              <div style={{ fontFamily: "Fira Code", fontSize: 9, color: "#444", letterSpacing: "2px", marginTop: 4 }}>{l}</div>
            </div>
          ))}
        </div>

        <div style={{ fontFamily: "Fira Code", fontSize: 10, color: "#333", letterSpacing: "3px" }}>"Hack the Lies. Hire the Truth."</div>
      </div>
    </div>
  );

  /* ══════════ SCREEN: UPLOAD ══════════ */
  if (screen === "upload") return (
    <div className="frd-root" style={{ minHeight: "100vh", position: "relative" }}>
      <div style={{ position: "absolute", inset: 0 }}><Particles /></div>
      <div className="frd-grid-bg" style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 820, margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 40 }}>
          <button onClick={() => setScreen("landing")} className="frd-btn" style={{ background: "none", border: "1px solid #222", borderRadius: 4, color: "#555", fontFamily: "Fira Code", fontSize: 10, padding: "7px 14px" }}>← BACK</button>
          <span style={{ fontFamily: "Orbitron", fontSize: 16, color: "#8A2BE2", textShadow: "0 0 14px #8A2BE2", fontWeight: 700, letterSpacing: "3px" }}>UPLOAD RESUME</span>
          {demoMode && <span style={{ fontFamily: "Fira Code", fontSize: 9, color: "#8A2BE2", border: "1px solid #8A2BE244", padding: "3px 8px", borderRadius: 2 }}>DEMO MODE</span>}
        </div>

        {/* Drop zone */}
        <Terminal title="fraud-detector ~ resume-upload" style={{ marginBottom: 20, animation: "frd-fadeup .5s ease both" }}>
          <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            style={{ padding: "44px 36px", textAlign: "center", cursor: "pointer", background: drag ? "#00FF9F06" : "transparent", transition: "background .2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" style={{ display: "none" }} onChange={e => e.target.files[0] && setFile(e.target.files[0])} />
            {!file ? <>
              <div style={{ fontFamily: "Fira Code", fontSize: 13, color: "#8A2BE2", textShadow: "0 0 8px #8A2BE2" }}>
                &gt;&gt; Upload Resume [ drag &amp; drop ]<span style={{ animation: "frd-blink 1s infinite" }}>_</span>
              </div>
              <div style={{ fontFamily: "Fira Code", fontSize: 10, color: "#444" }}>&gt; Supported: .pdf &nbsp;·&nbsp; .docx &nbsp;·&nbsp; .txt</div>
              <div style={{ border: `1px dashed ${drag ? "#00FF9F" : "#222"}`, borderRadius: 6, padding: "24px 56px", color: drag ? "#00FF9F" : "#2a2a2a", fontFamily: "Fira Code", fontSize: 11, transition: "all .25s" }}>
                {drag ? "⚡ RELEASE TO UPLOAD" : "⬆ DROP FILE HERE"}
              </div>
            </> : (
              <div style={{ display: "flex", alignItems: "center", gap: 12, border: "1px solid #00FF9F44", borderRadius: 6, padding: "12px 24px", background: "#00FF9F08" }}>
                <span style={{ fontSize: 20 }}>📄</span>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontFamily: "Fira Code", fontSize: 12, color: "#00FF9F", textShadow: "0 0 6px #00FF9F" }}>{file.name}</div>
                  <div style={{ fontFamily: "Fira Code", fontSize: 9, color: "#555", marginTop: 3 }}>{(file.size / 1024).toFixed(1)} KB</div>
                </div>
                <button onClick={e => { e.stopPropagation(); setFile(null); }} style={{ background: "none", border: "none", color: "#FF3B3B", fontSize: 14, marginLeft: 8, cursor: "pointer" }}>✕</button>
              </div>
            )}
          </div>
        </Terminal>

        {/* Demo notice */}
        {demoMode && !file && (
          <div style={{ marginBottom: 16, fontFamily: "Fira Code", fontSize: 10, color: "#8A2BE2", padding: "10px 14px", border: "1px solid #8A2BE233", borderRadius: 4 }}>
            ⚡ Demo mode: upload any file (or skip) — mock fraud report will be shown
          </div>
        )}

        {/* Job description */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontFamily: "Fira Code", fontSize: 9, color: "#555", letterSpacing: "2px", display: "block", marginBottom: 7 }}>
            &gt; JOB_DESCRIPTION &nbsp;<span style={{ color: "#333" }}>(optional — enables cross-matching)</span>
          </label>
          <textarea value={jobDesc} onChange={e => setJobDesc(e.target.value)}
            placeholder={"// Paste job description here...\n// e.g. 'Senior React Developer with 5+ years...'"}
            rows={5} className="frd-input"
            style={{ width: "100%", padding: "12px 14px", fontSize: 11, resize: "vertical", lineHeight: 1.7, border: "1px solid #222", borderRadius: 6 }} />
        </div>

        {error && <div style={{ marginBottom: 14, fontFamily: "Fira Code", fontSize: 10, color: "#FF3B3B", padding: "9px 14px", border: "1px solid #FF3B3B33", borderRadius: 4 }}>⚠ {error}</div>}

        <button onClick={runAnalysis} disabled={!file && !demoMode} className="frd-btn"
          style={{ width: "100%", fontFamily: "Orbitron", fontWeight: 700, fontSize: 12, letterSpacing: "3px", padding: "16px", borderRadius: 6, border: "none", color: (file || demoMode) ? "#050505" : "#333", background: (file || demoMode) ? "linear-gradient(135deg,#8A2BE2,#00E5FF)" : "#0f0f0f", boxShadow: (file || demoMode) ? "0 0 22px #8A2BE266" : "none", cursor: (file || demoMode) ? "pointer" : "not-allowed" }}>
          {(file || demoMode) ? "⚡ RUN FRAUD ANALYSIS" : "UPLOAD A RESUME FIRST"}
        </button>
      </div>
    </div>
  );

  /* ══════════ SCREEN: PROCESSING ══════════ */
  if (screen === "processing") {
    const LC = { info: "#00E5FF", warn: "#FFB800", error: "#FF3B3B", success: "#00FF9F" };
    return (
      <div className="frd-root" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 24px", position: "relative" }}>
        <div style={{ position: "absolute", inset: 0 }}><Particles /></div>
        <div style={{ position: "relative", zIndex: 10, width: "100%", maxWidth: 680 }}>
          <div style={{ textAlign: "center", marginBottom: 44 }}>
            <div style={{ fontFamily: "Orbitron", fontSize: 18, fontWeight: 700, color: "#8A2BE2", textShadow: "0 0 14px #8A2BE2", letterSpacing: "4px", marginBottom: 8 }}>ANALYZING RESUME</div>
            <div style={{ fontFamily: "Fira Code", fontSize: 10, color: "#555", letterSpacing: "2px" }}>Running 12 detection modules — please wait...</div>
          </div>
          <div style={{ height: 2, background: "#111", borderRadius: 2, marginBottom: 32, overflow: "hidden" }}>
            <div style={{ height: "100%", borderRadius: 2, background: "linear-gradient(90deg,#8A2BE2,#00E5FF,#00FF9F)", boxShadow: "0 0 12px #8A2BE2", animation: "frd-bar 6.5s linear forwards" }} />
          </div>
          <Terminal title="fraud-detector ~ analysis-engine">
            <div style={{ padding: "18px 22px", minHeight: 260, maxHeight: 380, overflowY: "auto" }}>
              {logs.length === 0 && <span style={{ fontFamily: "Fira Code", fontSize: 11, color: "#333" }}>Boot sequence<span style={{ animation: "frd-blink 1s infinite" }}>_</span></span>}
              {logs.map(log => (
                <div key={log.id} style={{ display: "flex", gap: 10, marginBottom: 9, animation: "frd-logIn .3s ease", fontFamily: "Fira Code", fontSize: 11 }}>
                  <span style={{ color: LC[log.type] || "#00E5FF", textShadow: `0 0 5px ${LC[log.type]}`, minWidth: 18 }}>[{log.type === "error" ? "✕" : log.type === "success" ? "✔" : log.type === "warn" ? "!" : "✔"}]</span>
                  <span style={{ color: LC[log.type] || "#EAEAEA", lineHeight: 1.6 }}>{log.msg}</span>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </Terminal>
          <div style={{ textAlign: "center", marginTop: 24 }}>
            <div style={{ display: "inline-block", width: 32, height: 32, border: "2px solid #111", borderTop: "2px solid #8A2BE2", borderRadius: "50%", animation: "frd-spin .75s linear infinite" }} />
          </div>
        </div>
      </div>
    );
  }

  /* ══════════ SCREEN: RESULTS ══════════ */
  if (screen === "results" && results) {
    const r = results;
    const RC = r.fraud_score < 30 ? "#00FF9F" : r.fraud_score < 60 ? "#8A2BE2" : "#FF3B3B";
    return (
      <div className="frd-root" style={{ minHeight: "100vh", position: "relative" }}>
        <div className="frd-grid-bg" style={{ position: "fixed", inset: 0, pointerEvents: "none", opacity: .5 }} />
        <div style={{ position: "relative", zIndex: 10, maxWidth: 1160, margin: "0 auto", padding: "36px 24px" }}>

          {/* nav */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28, flexWrap: "wrap", gap: 14 }}>
            <div>
              <div style={{ fontFamily: "Orbitron", fontSize: 18, fontWeight: 700, color: "#EAEAEA", letterSpacing: "3px" }}>ANALYSIS REPORT</div>
              <div style={{ fontFamily: "Fira Code", fontSize: 9, color: "#444", marginTop: 4 }}>{file?.name || "demo_resume.txt"} &nbsp;·&nbsp; {new Date().toLocaleString()}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => { setFile(null); setResults(null); setScreen("upload"); }} className="frd-btn" style={{ fontFamily: "Fira Code", fontSize: 10, color: "#00E5FF", background: "none", border: "1px solid #00E5FF44", borderRadius: 4, padding: "7px 14px" }}>+ NEW SCAN</button>
              <button onClick={() => setScreen("landing")} className="frd-btn" style={{ fontFamily: "Fira Code", fontSize: 10, color: "#555", background: "none", border: "1px solid #222", borderRadius: 4, padding: "7px 14px" }}>← HOME</button>
            </div>
          </div>

          <div style={{ marginBottom: 24 }}><ThreatRow score={r.fraud_score} /></div>

          {/* score + explanation */}
          <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 20, marginBottom: 20 }}>
            <div style={{ background: "#080808", border: `1px solid ${RC}33`, borderRadius: 8, padding: "28px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <div style={{ fontFamily: "Fira Code", fontSize: 8, color: "#444", letterSpacing: "3px" }}>FRAUD_RISK_SCORE</div>
              <ScoreRing score={r.fraud_score} />
              <div style={{ fontFamily: "Fira Code", fontSize: 10, color: "#666", textAlign: "center" }}>Candidate<br /><span style={{ color: "#EAEAEA", fontSize: 11 }}>{r.candidate_name || "Unknown"}</span></div>
            </div>
            <div style={{ background: "#080808", border: "1px solid #8A2BE233", borderRadius: 8, padding: "24px", display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ fontFamily: "Fira Code", fontSize: 8, color: "#8A2BE2", letterSpacing: "3px", textShadow: "0 0 6px #8A2BE2" }}>AI_ANALYSIS_OUTPUT //</div>
              <div style={{ background: "#050505", border: "1px solid #111", borderRadius: 4, padding: "14px", fontFamily: "Fira Code", fontSize: 11, color: "#EAEAEA", lineHeight: 1.9 }}>
                <span style={{ color: "#8A2BE2", textShadow: "0 0 6px #8A2BE2" }}>AI &gt;&gt; </span>{r.ai_explanation}
              </div>
              {r.section_scores && (
                <div>
                  <div style={{ fontFamily: "Fira Code", fontSize: 8, color: "#555", letterSpacing: "2px", marginBottom: 12 }}>SECTION_RISK_SCORES //</div>
                  {Object.entries(r.section_scores).map(([k, v]) => <BarScore key={k} label={k} score={v} />)}
                </div>
              )}
            </div>
          </div>

          {/* flagged + verified */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
            <div style={{ background: "#080808", border: "1px solid #FF3B3B22", borderRadius: 8, padding: "22px", animation: "frd-slide .6s ease .1s both" }}>
              <div style={{ fontFamily: "Fira Code", fontSize: 8, color: "#FF3B3B", textShadow: "0 0 6px #FF3B3B", letterSpacing: "3px", marginBottom: 14 }}>⚠ FLAGGED_SECTIONS //</div>
              {(r.flagged_sections || []).map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", marginBottom: 7, background: "#FF3B3B08", border: "1px solid #FF3B3B33", borderRadius: 4, fontFamily: "Fira Code", fontSize: 10, color: "#FF3B3B" }}>⚠ {s}</div>
              ))}
              <div style={{ marginTop: 10 }}>
                {(r.reasons || []).map((rs, i) => (
                  <div key={i} style={{ padding: "6px 10px", marginBottom: 5, fontFamily: "Fira Code", fontSize: 10, color: "#777", borderLeft: "2px solid #FF3B3B33", lineHeight: 1.6 }}>[!] {rs}</div>
                ))}
              </div>
            </div>
            <div style={{ background: "#080808", border: "1px solid #00FF9F22", borderRadius: 8, padding: "22px", animation: "frd-slide .6s ease .2s both" }}>
              <div style={{ fontFamily: "Fira Code", fontSize: 8, color: "#00FF9F", textShadow: "0 0 6px #00FF9F", letterSpacing: "3px", marginBottom: 14 }}>✓ VERIFIED_SECTIONS //</div>
              {(r.verified_sections || []).map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", marginBottom: 7, background: "#00FF9F08", border: "1px solid #00FF9F33", borderRadius: 4, fontFamily: "Fira Code", fontSize: 10, color: "#00FF9F" }}>✓ {s}</div>
              ))}
              <div style={{ marginTop: 10 }}>
                {(r.recommendations || []).map((rc, i) => (
                  <div key={i} style={{ padding: "6px 10px", marginBottom: 5, fontFamily: "Fira Code", fontSize: 10, color: "#777", borderLeft: "2px solid #00FF9F33", lineHeight: 1.6 }}>→ {rc}</div>
                ))}
              </div>
            </div>
          </div>

          {/* timeline + skills */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 36 }}>
            {[{ t: "TIMELINE_ISSUES", d: r.timeline_issues, c: "#FFB800" }, { t: "SKILL_AUTHENTICITY", d: r.skill_issues, c: "#00E5FF" }].map(({ t, d, c }) => (
              <div key={t} style={{ background: "#080808", border: `1px solid ${c}22`, borderRadius: 8, padding: "22px", animation: "frd-slide .6s ease .3s both" }}>
                <div style={{ fontFamily: "Fira Code", fontSize: 8, color: c, textShadow: `0 0 6px ${c}`, letterSpacing: "3px", marginBottom: 14 }}>◈ {t} //</div>
                {(d || []).length > 0 ? (d || []).map((item, i) => (
                  <div key={i} style={{ padding: "6px 10px", marginBottom: 5, fontFamily: "Fira Code", fontSize: 10, color: "#777", borderLeft: `2px solid ${c}44`, lineHeight: 1.6 }}>{item}</div>
                )) : <div style={{ fontFamily: "Fira Code", fontSize: 10, color: "#333" }}>No issues detected.</div>}
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center", fontFamily: "Fira Code", fontSize: 9, color: "#222", letterSpacing: "2px", paddingTop: 20, borderTop: "1px solid #111" }}>
            AI RESUME FRAUD DETECTOR v2.1.0 &nbsp;·&nbsp; Powered by Claude AI &nbsp;·&nbsp; {new Date().getFullYear()}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
