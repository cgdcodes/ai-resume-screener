import { useState, useRef } from "react";

const SAMPLE_RESUME = `John Doe | john@email.com | LinkedIn: linkedin.com/in/johndoe

SUMMARY
Software engineer with 3 years of experience building web applications using React and Node.js.

SKILLS
JavaScript, React, Node.js, HTML, CSS, Git, REST APIs, MongoDB

EXPERIENCE
Frontend Developer — TechCorp (2022–2025)
• Built UI components using React
• Worked with backend team on API integration
• Fixed bugs and maintained existing codebase
• Participated in code reviews

Junior Developer — StartupXYZ (2021–2022)
• Helped build a dashboard using JavaScript
• Wrote unit tests

EDUCATION
B.Sc. Computer Science — NSYSU (2021)`;

const SAMPLE_JD = `Senior Frontend Engineer — FinTech Startup

We are looking for a Senior Frontend Engineer to join our growing team.

Requirements:
• 4+ years of experience with React and TypeScript
• Strong proficiency in Next.js and server-side rendering
• Experience with CI/CD pipelines (GitHub Actions, Jenkins)
• Proficiency with AWS or GCP cloud services
• Experience with performance optimization and Core Web Vitals
• Strong understanding of agile/scrum methodologies
• Experience with GraphQL APIs
• Knowledge of Docker and containerization
• Excellent communication and leadership skills
• Experience mentoring junior developers

Nice to have:
• Experience with React Native
• Knowledge of Figma and design systems
• Open source contributions`;

const BADGE_STYLES = {
  match:   { bg:"#dcfce7", color:"#166534", border:"#bbf7d0" },
  missing: { bg:"#fee2e2", color:"#991b1b", border:"#fecaca" },
  partial: { bg:"#fef3c7", color:"#92400e", border:"#fde68a" },
};

function Badge({ text, type }) {
  const s = BADGE_STYLES[type] || BADGE_STYLES.match;
  return (
    <span style={{ display:"inline-block", padding:"4px 12px", borderRadius:999, fontSize:12, fontWeight:500, background:s.bg, color:s.color, border:`1px solid ${s.border}`, margin:"3px 4px 3px 0" }}>
      {text}
    </span>
  );
}

function CircleScore({ score }) {
  const r = 52, circ = 2 * Math.PI * r;
  const color = score >= 75 ? "#16a34a" : score >= 50 ? "#d97706" : "#dc2626";
  const bg    = score >= 75 ? "#dcfce7"  : score >= 50 ? "#fef3c7"  : "#fee2e2";
  return (
    <div style={{ position:"relative", width:130, height:130 }}>
      <svg width="130" height="130" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r={r} fill="none" stroke={bg} strokeWidth="12"/>
        <circle cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="12"
          strokeDasharray={circ} strokeDashoffset={circ-(score/100)*circ}
          strokeLinecap="round" transform="rotate(-90 65 65)"
          style={{ transition:"stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)" }}/>
      </svg>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
        <span style={{ fontSize:28, fontWeight:700, color, lineHeight:1 }}>{score}</span>
        <span style={{ fontSize:11, color:"#6b7280", fontWeight:500 }}>/ 100</span>
      </div>
    </div>
  );
}

function Spinner({ size=14 }) {
  return <span style={{ display:"inline-block", width:size, height:size, border:`2px solid currentColor`, borderTopColor:"transparent", borderRadius:"50%", animation:"spin 0.7s linear infinite", verticalAlign:"middle", marginRight:6 }} />;
}

function Card({ children, style={} }) {
  return <div style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:14, padding:"18px 20px", ...style }}>{children}</div>;
}

function SectionTitle({ children }) {
  return <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:12 }}>{children}</div>;
}

function Btn({ children, onClick, disabled, color="#2563eb", textColor="#fff", outline=false, style={} }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding:"10px 20px", fontSize:13, fontWeight:600, borderRadius:10,
      border: outline ? `1.5px solid ${color}` : "none",
      background: disabled ? "#f3f4f6" : outline ? "transparent" : color,
      color: disabled ? "#9ca3af" : outline ? color : textColor,
      cursor: disabled ? "default" : "pointer",
      transition:"all 0.15s", display:"inline-flex", alignItems:"center", gap:6,
      ...style
    }}>{children}</button>
  );
}

const TABS = [
  { id:"gaps",     label:"Gaps & Fixes",   icon:"⚠️" },
  { id:"keywords", label:"Keywords",        icon:"🏷️" },
  { id:"optimize", label:"Bullets",         icon:"✨" },
  { id:"diff",     label:"Tailored Resume", icon:"📝" },
  { id:"cover",    label:"Cover Letter",    icon:"✉️" },
];

const API = "/api/claude";

export default function App() {
  const [step, setStep] = useState("upload");
  const [resume, setResume] = useState(SAMPLE_RESUME);
  const [jd, setJd] = useState(SAMPLE_JD);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("gaps");
  const [optimizing, setOptimizing] = useState(null);
  const [optimized, setOptimized] = useState({});
  const [tailored, setTailored] = useState("");
  const [cover, setCover] = useState("");
  const [genTailored, setGenTailored] = useState(false);
  const [genCover, setGenCover] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState("");
  const fileRef = useRef();

  async function callClaude(system, userMsg) {
    const res = await fetch(API, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000, system, messages:[{ role:"user", content:userMsg }] }),
    });
    const d = await res.json();
    return d.content.find(b => b.type==="text")?.text || "";
  }

  async function analyze() {
    if (!resume.trim() || !jd.trim()) return;
    setLoading(true); setStep("analyze");
    try {
      const text = await callClaude(
        `You are an expert ATS resume analyzer. Return ONLY valid JSON, no markdown:
{"score":<0-100>,"scoreReason":"<1 sentence>","matchedKeywords":["..."],"missingKeywords":["..."],"partialMatches":["..."],"gaps":[{"title":"...","detail":"..."}],"strengths":["..."],"bulletPoints":[{"original":"<exact text>","issue":"..."}]}
Return 3-6 gaps, 2-4 strengths, 3-4 bulletPoints.`,
        `RESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}`
      );
      setResult(JSON.parse(text.replace(/```json|```/g,"").trim()));
      setStep("results");
    } catch { alert("Analysis failed. Try again."); setStep("upload"); }
    setLoading(false);
  }

  async function optimizeBullet(b, i) {
    setOptimizing(i);
    try {
      const text = await callClaude(
        `Expert resume writer. Return ONLY JSON: {"rewritten":"<bullet>","why":"<1 sentence>"}`,
        `JD:\n${jd}\n\nOriginal: ${b.original}\nIssue: ${b.issue}\nRewrite results-oriented, ATS-friendly.`
      );
      setOptimized(p => ({ ...p, [i]: JSON.parse(text.replace(/```json|```/g,"").trim()) }));
    } catch { setOptimized(p => ({ ...p, [i]: { rewritten:"Could not optimize.", why:"" } })); }
    setOptimizing(null);
  }

  async function generateTailored() {
    setGenTailored(true);
    try {
      const bullets = result.bulletPoints.map((b,i) => optimized[i] ? `Original: ${b.original}\nRewrite as: ${optimized[i].rewritten}` : "").filter(Boolean).join("\n\n");
      const text = await callClaude(
        `Professional resume writer. Rewrite resume fully tailored to the JD. Add missing keywords naturally. Make bullets results-oriented. Keep same structure. Return plain text, use ALL CAPS for section headings, no markdown.`,
        `RESUME:\n${resume}\n\nJD:\n${jd}\n\nBULLET REWRITES:\n${bullets||"Apply best judgment."}\n\nMISSING KEYWORDS: ${(result.missingKeywords||[]).join(", ")}`
      );
      setTailored(text);
    } catch { setTailored("Generation failed. Please try again."); }
    setGenTailored(false);
  }

  async function generateCover() {
    setGenCover(true);
    try {
      const text = await callClaude(
        `Professional cover letter writer. Write a compelling 3-paragraph cover letter. Hook + role. 2-3 specific achievements matched to JD. Closing with CTA. No filler. Return plain text only.`,
        `RESUME:\n${resume}\n\nJD:\n${jd}`
      );
      setCover(text);
    } catch { setCover("Generation failed. Please try again."); }
    setGenCover(false);
  }

  async function handleFile(file) {
    if (!file) return;
    setFileName(file.name);
    if (file.type === "application/pdf") {
      const base64 = await new Promise((res,rej) => { const r=new FileReader(); r.onload=()=>res(r.result.split(",")[1]); r.onerror=rej; r.readAsDataURL(file); });
      try {
        const resp = await fetch(API, {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000, system:"Extract all text from this resume PDF exactly. Return plain text only, preserve structure with newlines. No commentary.", messages:[{ role:"user", content:[{ type:"document", source:{ type:"base64", media_type:"application/pdf", data:base64 }},{ type:"text", text:"Extract all resume text." }] }] }),
        });
        const d = await resp.json();
        setResume(d.content.find(b=>b.type==="text")?.text || "");
      } catch { alert("Could not read PDF."); }
    } else {
      const r = new FileReader(); r.onload=ev=>setResume(ev.target.result); r.readAsText(file);
    }
  }

  function download(content, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content],{type:"text/plain"}));
    a.download = name; a.click();
  }

  const scoreColor = result ? (result.score>=75?"#16a34a":result.score>=50?"#d97706":"#dc2626") : "#374151";
  const scoreLabel = result ? (result.score>=75?"Strong Match 🎉":result.score>=50?"Partial Match ⚠️":"Weak Match ❌") : "";
  const scoreBg    = result ? (result.score>=75?"#f0fdf4":result.score>=50?"#fffbeb":"#fef2f2") : "#f9fafb";

  return (
    <div style={{ fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", background:"#f8fafc", minHeight:"100vh", padding:"24px 16px" }}>
      <style>{`
        @keyframes spin { to { transform:rotate(360deg) } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
        * { box-sizing:border-box }
        textarea, input { outline:none; font-family:inherit }
        textarea { border:1.5px solid #e5e7eb; border-radius:10px; padding:12px; width:100%; resize:vertical; font-size:13px; line-height:1.7; color:#111827; background:#fff; transition:border 0.15s }
        textarea:focus { border-color:#2563eb; box-shadow:0 0 0 3px #2563eb18 }
      `}</style>

      <div style={{ maxWidth:800, margin:"0 auto 24px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:4 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"linear-gradient(135deg,#2563eb,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 }}>🎯</div>
          <div>
            <div style={{ fontSize:22, fontWeight:700, color:"#111827", letterSpacing:"-0.02em" }}>AI Resume Screener</div>
            <div style={{ fontSize:13, color:"#6b7280" }}>Beat the ATS black hole — analyze, optimize & tailor your resume</div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth:800, margin:"0 auto" }}>
        <div style={{ display:"flex", alignItems:"center", marginBottom:24, gap:0 }}>
          {[["1","Input"],["2","Analyzing"],["3","Results"]].map(([num,label],i) => {
            const active = (step==="upload"&&i===0)||(step==="analyze"&&i===1)||(step==="results"&&i===2);
            const done   = (step==="results"&&i<2)||(step==="analyze"&&i===0);
            return (
              <div key={num} style={{ display:"flex", alignItems:"center", flex:i<2?1:"auto" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <div style={{ width:28, height:28, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, background:done?"#2563eb":active?"#2563eb":"#e5e7eb", color:done||active?"#fff":"#9ca3af", transition:"all 0.3s" }}>
                    {done?"✓":num}
                  </div>
                  <span style={{ fontSize:13, fontWeight:active?600:400, color:active?"#111827":"#9ca3af" }}>{label}</span>
                </div>
                {i<2&&<div style={{ flex:1, height:2, background:done?"#2563eb":"#e5e7eb", margin:"0 12px", transition:"background 0.3s" }}/>}
              </div>
            );
          })}
        </div>

        {step==="upload" && (
          <div style={{ animation:"fadeIn 0.3s ease" }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:16 }}>
              <Card>
                <SectionTitle>Your Resume</SectionTitle>
                <input ref={fileRef} type="file" accept=".txt,.pdf" onChange={e=>handleFile(e.target.files[0])} style={{ display:"none" }}/>
                <div
                  onClick={()=>fileRef.current.click()}
                  onDragOver={e=>{e.preventDefault();setDragOver(true)}}
                  onDragLeave={()=>setDragOver(false)}
                  onDrop={e=>{e.preventDefault();setDragOver(false);handleFile(e.dataTransfer.files[0])}}
                  style={{ border:`2px dashed ${dragOver?"#2563eb":"#d1d5db"}`, borderRadius:12, background:dragOver?"#eff6ff":"#f9fafb", padding:"20px 16px", textAlign:"center", cursor:"pointer", marginBottom:12, transition:"all 0.2s" }}
                >
                  <div style={{ fontSize:30, marginBottom:6 }}>{ fileName ? "✅" : "📄" }</div>
                  <div style={{ fontSize:13, fontWeight:600, color:"#374151", marginBottom:2 }}>
                    {fileName ? fileName : "Drop PDF or TXT here"}
                  </div>
                  <div style={{ fontSize:12, color:"#9ca3af" }}>{fileName ? "Click to replace" : "or click to browse"}</div>
                </div>
                <textarea value={resume} onChange={e=>setResume(e.target.value)} rows={8} placeholder="…or paste resume text here"/>
              </Card>
              <Card>
                <SectionTitle>Job Description</SectionTitle>
                <div style={{ height:62 }}/>
                <textarea value={jd} onChange={e=>setJd(e.target.value)} rows={8} placeholder="Paste the job description here..."/>
              </Card>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <Btn outline color="#6b7280" textColor="#6b7280" onClick={()=>{setResume(SAMPLE_RESUME);setJd(SAMPLE_JD);setFileName("")}}>Load sample data</Btn>
              <Btn color="#2563eb" onClick={analyze} disabled={!resume.trim()||!jd.trim()} style={{ padding:"12px 32px", fontSize:14, borderRadius:12 }}>
                Analyze Resume →
              </Btn>
            </div>
          </div>
        )}

        {step==="analyze" && (
          <Card style={{ textAlign:"center", padding:"64px 20px", animation:"fadeIn 0.3s ease" }}>
            <div style={{ fontSize:44, marginBottom:16 }}>🔍</div>
            <div style={{ fontSize:18, fontWeight:700, color:"#111827", marginBottom:8 }}>Analyzing your resume...</div>
            <div style={{ fontSize:13, color:"#6b7280", marginBottom:24 }}>Matching keywords · Scoring ATS · Identifying gaps</div>
            <div style={{ display:"flex", justifyContent:"center", gap:8, flexWrap:"wrap" }}>
              {["Parsing resume","Matching JD","Scoring","Checking bullets"].map((s,i)=>(
                <div key={s} style={{ fontSize:12, padding:"4px 12px", borderRadius:999, background:"#f3f4f6", color:"#6b7280", animation:`fadeIn 0.4s ease ${i*0.3}s both` }}>{s}</div>
              ))}
            </div>
          </Card>
        )}

        {step==="results" && result && (
          <div style={{ animation:"fadeIn 0.3s ease" }}>
            <div style={{ background:scoreBg, border:`1px solid ${scoreColor}33`, borderRadius:16, padding:"20px 24px", marginBottom:20, display:"grid", gridTemplateColumns:"auto 1fr auto", gap:20, alignItems:"center" }}>
              <CircleScore score={result.score}/>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:4 }}>ATS Match Score</div>
                <div style={{ fontSize:24, fontWeight:700, color:scoreColor, marginBottom:6 }}>{scoreLabel}</div>
                <div style={{ fontSize:13, color:"#374151", lineHeight:1.6 }}>{result.scoreReason}</div>
              </div>
              <Btn outline color="#6b7280" textColor="#6b7280" onClick={()=>{setStep("upload");setResult(null);setOptimized({});setTailored("");setCover("");setFileName("")}}>
                ← Start over
              </Btn>
            </div>

            <div style={{ display:"flex", gap:4, background:"#f3f4f6", borderRadius:12, padding:4, marginBottom:20 }}>
              {TABS.map(t=>(
                <button key={t.id} onClick={()=>setActiveTab(t.id)} style={{
                  flex:1, padding:"8px 6px", fontSize:12, fontWeight:activeTab===t.id?600:500,
                  border:"none", borderRadius:9, cursor:"pointer", transition:"all 0.15s",
                  background:activeTab===t.id?"#fff":"transparent",
                  color:activeTab===t.id?"#111827":"#6b7280",
                  boxShadow:activeTab===t.id?"0 1px 4px #0000001a":"none"
                }}>
                  <span style={{ marginRight:4 }}>{t.icon}</span>{t.label}
                </button>
              ))}
            </div>

            {activeTab==="gaps" && (
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, animation:"fadeIn 0.2s ease" }}>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:10 }}>❌ Gaps to fix</div>
                  {(result.gaps||[]).map((g,i)=>(
                    <div key={i} style={{ background:"#fff", border:"1px solid #fecaca", borderLeft:"4px solid #dc2626", borderRadius:12, padding:"12px 14px", marginBottom:10 }}>
                      <div style={{ fontWeight:600, fontSize:13, color:"#111827", marginBottom:4 }}>{g.title}</div>
                      <div style={{ fontSize:12, color:"#6b7280", lineHeight:1.6 }}>{g.detail}</div>
                    </div>
                  ))}
                </div>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:10 }}>✅ Strengths</div>
                  {(result.strengths||[]).map((s,i)=>(
                    <div key={i} style={{ background:"#f0fdf4", border:"1px solid #bbf7d0", borderLeft:"4px solid #16a34a", borderRadius:12, padding:"12px 14px", marginBottom:10 }}>
                      <div style={{ fontSize:13, color:"#166534", lineHeight:1.6 }}>{s}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab==="keywords" && (
              <div style={{ display:"flex", flexDirection:"column", gap:16, animation:"fadeIn 0.2s ease" }}>
                {[
                  { label:"✅ Matched keywords", items:result.matchedKeywords, type:"match", desc:"Already in your resume" },
                  { label:"⚠️ Partial matches", items:result.partialMatches, type:"partial", desc:"Mentioned but not strong enough" },
                  { label:"❌ Missing — add these", items:result.missingKeywords, type:"missing", desc:"In JD but absent from resume" },
                ].map(({ label, items, type, desc }) => items?.length>0 && (
                  <Card key={type}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:10 }}>
                      <div style={{ fontSize:13, fontWeight:600, color:"#111827" }}>{label}</div>
                      <div style={{ fontSize:11, color:"#9ca3af" }}>{desc}</div>
                    </div>
                    <div>{items.map(k=><Badge key={k} text={k} type={type}/>)}</div>
                  </Card>
                ))}
              </div>
            )}

            {activeTab==="optimize" && (
              <div style={{ display:"flex", flexDirection:"column", gap:14, animation:"fadeIn 0.2s ease" }}>
                <div style={{ fontSize:13, color:"#6b7280" }}>Rewrite weak bullets to be results-oriented and ATS-aligned.</div>
                {(result.bulletPoints||[]).map((b,i)=>(
                  <Card key={i} style={{ padding:0, overflow:"hidden" }}>
                    <div style={{ padding:"14px 16px", background:"#fef2f2", borderBottom:"1px solid #fecaca" }}>
                      <div style={{ fontSize:11, fontWeight:700, color:"#991b1b", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.06em" }}>Original</div>
                      <div style={{ fontSize:13, color:"#111827", lineHeight:1.6 }}>• {b.original}</div>
                      <div style={{ fontSize:12, color:"#dc2626", marginTop:5 }}>⚠ {b.issue}</div>
                    </div>
                    {optimized[i] ? (
                      <div style={{ padding:"14px 16px", background:"#f0fdf4" }}>
                        <div style={{ fontSize:11, fontWeight:700, color:"#166534", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.06em" }}>✨ Optimized</div>
                        <div style={{ fontSize:13, color:"#111827", lineHeight:1.6, fontWeight:500 }}>• {optimized[i].rewritten}</div>
                        {optimized[i].why && <div style={{ fontSize:12, color:"#16a34a", marginTop:5 }}>{optimized[i].why}</div>}
                      </div>
                    ) : (
                      <div style={{ padding:"12px 16px" }}>
                        <Btn color="#2563eb" onClick={()=>optimizeBullet(b,i)} disabled={optimizing===i} style={{ padding:"7px 16px", fontSize:12 }}>
                          {optimizing===i?<><Spinner size={12}/>Rewriting...</>:"✨ Rewrite with AI"}
                        </Btn>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}

            {activeTab==="diff" && (
              <div style={{ animation:"fadeIn 0.2s ease" }}>
                <div style={{ fontSize:13, color:"#6b7280", marginBottom:14 }}>Generate a fully tailored resume with missing keywords integrated and bullets optimized.</div>
                {!tailored ? (
                  <Btn color="#7c3aed" onClick={generateTailored} disabled={genTailored} style={{ padding:"12px 28px", fontSize:13 }}>
                    {genTailored?<><Spinner/>Generating...</>:"✨ Generate Tailored Resume"}
                  </Btn>
                ) : (
                  <div>
                    <div style={{ display:"flex", justifyContent:"flex-end", gap:8, marginBottom:12 }}>
                      <Btn outline color="#6b7280" textColor="#6b7280" onClick={()=>setTailored("")} style={{ padding:"7px 14px", fontSize:12 }}>Regenerate</Btn>
                      <Btn color="#2563eb" onClick={()=>download(tailored,"tailored-resume.txt")} style={{ padding:"7px 16px", fontSize:12 }}>⬇ Download .txt</Btn>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                      {[["Original","#dc2626",resume],["Tailored ✨","#16a34a",tailored]].map(([title,color,content])=>(
                        <div key={title}>
                          <div style={{ fontSize:12, fontWeight:700, color, marginBottom:8, padding:"4px 10px", background:color+"18", borderRadius:6, display:"inline-block" }}>{title}</div>
                          <div style={{ fontSize:12, fontFamily:"monospace", lineHeight:1.75, whiteSpace:"pre-wrap", background:"#fff", border:`1px solid ${color}33`, borderRadius:12, padding:"14px 16px", maxHeight:420, overflowY:"auto", color:"#374151" }}>{content}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab==="cover" && (
              <div style={{ animation:"fadeIn 0.2s ease" }}>
                <div style={{ fontSize:13, color:"#6b7280", marginBottom:14 }}>Generate a tailored cover letter matched to this job and your background.</div>
                {!cover ? (
                  <Btn color="#db2777" onClick={generateCover} disabled={genCover} style={{ padding:"12px 28px", fontSize:13 }}>
                    {genCover?<><Spinner/>Writing...</>:"✍️ Generate Cover Letter"}
                  </Btn>
                ) : (
                  <div>
                    <div style={{ display:"flex", justifyContent:"flex-end", gap:8, marginBottom:12 }}>
                      <Btn outline color="#6b7280" textColor="#6b7280" onClick={()=>setCover("")} style={{ padding:"7px 14px", fontSize:12 }}>Regenerate</Btn>
                      <Btn color="#2563eb" onClick={()=>download(cover,"cover-letter.txt")} style={{ padding:"7px 16px", fontSize:12 }}>⬇ Download .txt</Btn>
                    </div>
                    <Card style={{ background:"#fdf4ff", border:"1px solid #e9d5ff" }}>
                      <div style={{ fontSize:13, lineHeight:1.9, whiteSpace:"pre-wrap", color:"#374151" }}>{cover}</div>
                    </Card>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}