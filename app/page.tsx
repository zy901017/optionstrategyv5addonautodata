"use client";
import { useMemo, useState } from "react";
import "./globals.css";
import InputPanel from "../components/InputPanel";
import ResultPanel from "../components/ResultPanel";
import SettingsPanel from "../components/SettingsPanel";
import { Inputs, compute, defaultSettings, Settings } from "../utils/calculations";

export default function Page(){
  const [state, setState] = useState<Inputs>({
    trend: "Up", earningsDays: 10, nearAtmIV: 42, farAtmIV: 30,
    buyDelta: 0.8, sellDelta: 0.28, buyTheta: -0.03, sellTheta: -0.08,
    buyVega: 0.20, sellVega: 0.05, // 链上 Vega 通常为正值；系统将把卖腿乘以 -1
    sellDTE: 21, hedges: []
  });
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const result = useMemo(()=>compute(state, settings), [state, settings]);

  const onFill = (p:"Up"|"Sideways"|"Down")=>{
    if (p==="Up") setState({ trend:"Up", earningsDays:10, nearAtmIV:42, farAtmIV:30, buyDelta:0.8, sellDelta:0.30, buyTheta:-0.03, sellTheta:-0.08, buyVega:0.20, sellVega:0.05, sellDTE:21, hedges:[] });
    else if (p==="Sideways") setState({ trend:"Sideways", earningsDays:8, nearAtmIV:48, farAtmIV:36, buyDelta:-0.32, sellDelta:-0.26, buyTheta:-0.04, sellTheta:-0.07, buyVega:0.15, sellVega:0.05, sellDTE:16, hedges:[] });
    else setState({ trend:"Down", earningsDays:6, nearAtmIV:58, farAtmIV:52, buyDelta:0.0, sellDelta:0.28, buyTheta:0.0, sellTheta:-0.10, buyVega:0.0, sellVega:0.04, sellDTE:9, hedges:[] });
  };

  return (
    <div className="max-w-5xl mx-auto p-5 space-y-4">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-lg font-bold">🧠 Option Strategy Dashboard v2.3.8（净值逻辑修复：卖腿自动翻号）</h1>
        <button className="btn" onClick={()=>{ setState({
          trend: "Up", earningsDays: 10, nearAtmIV: 42, farAtmIV: 30,
          buyDelta: 0.8, sellDelta: 0.30, buyTheta: -0.03, sellTheta: -0.08,
          buyVega: 0.20, sellVega: 0.05, sellDTE: 21, hedges: []
        }); setSettings(defaultSettings); }}>重置示例+权重</button>
      </header>

      <p className="muted">链上“所见即所得”：<b>卖腿(近月)</b>你直接填链上的 Δ/Θ/Vega（含符号），系统会自动按 Short 翻号计入<strong>净</strong>Greeks。</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputPanel value={state} onChange={setState} onFill={onFill} />
        <ResultPanel result={result} />
      </div>

      <SettingsPanel value={settings} onChange={setSettings} onReset={()=>setSettings(defaultSettings)} />

      <footer className="muted text-center pt-4">示例校验：PMCC — Δ净≈0.8-0.30=0.50；Θ净≈(-0.03)-(-0.08)=+0.05（涨能赚、横盘赚）。PutDiagonal — Δ净≈(-0.35)-(-0.25)=-0.10；Θ净≈(-0.04)-(-0.07)=+0.03。</footer>
    </div>
  );
}
