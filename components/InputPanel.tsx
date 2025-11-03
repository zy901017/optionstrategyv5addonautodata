"use client";
import React from "react";
import type { Inputs } from "../utils/calculations";

export default function InputPanel({
  value, onChange, onFill
}:{ value: Inputs; onChange:(v:Inputs)=>void; onFill:(preset:"Up"|"Sideways"|"Down")=>void }) {

  const set = (k: keyof Inputs) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => {
    const raw = e.target.value;
    const v:any = (k === "trend") ? raw : (raw === "" ? "" : Number(raw));
    onChange({ ...value, [k]: v } as Inputs);
  };

  return (
    <div className="card flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold mb-3">① 输入（按期权链“看见什么填什么”）</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">趋势方向</label>
            <select className="input" value={value.trend} onChange={set("trend")}>
              <option value="Up">Up（上涨）</option>
              <option value="Sideways">Sideways（横盘）</option>
              <option value="Down">Down（下跌）</option>
            </select>
          </div>
          <div>
            <label className="label">财报天数（可空）</label>
            <input className="input" type="number" value={value.earningsDays ?? ""} onChange={set("earningsDays")} />
          </div>
          <div>
            <label className="label">近月 ATM IV（%）</label>
            <input className="input" type="number" step="0.01" value={value.nearAtmIV} onChange={set("nearAtmIV")} />
          </div>
          <div>
            <label className="label">远月 ATM IV（%）</label>
            <input className="input" type="number" step="0.01" value={value.farAtmIV} onChange={set("farAtmIV")} />
          </div>

          <div>
            <label className="label">买腿 Δ（远月，链上数值-含符号）</label>
            <input className="input" type="number" step="0.01" value={value.buyDelta} onChange={set("buyDelta")} />
          </div>
          <div>
            <label className="label">卖腿 Δ（近月，链上数值-含符号，系统自动按Short翻号）</label>
            <input className="input" type="number" step="0.01" value={value.sellDelta} onChange={set("sellDelta")} />
          </div>

          <div>
            <label className="label">买腿 Θ（远月，链上数值-含符号）</label>
            <input className="input" type="number" step="0.01" value={value.buyTheta} onChange={set("buyTheta")} />
          </div>
          <div>
            <label className="label">卖腿 Θ（近月，链上数值-含符号，系统自动按Short翻号）</label>
            <input className="input" type="number" step="0.01" value={value.sellTheta} onChange={set("sellTheta")} />
          </div>

          <div>
            <label className="label">买腿 Vega（远月，可选，链上数值）</label>
            <input className="input" type="number" step="0.01" value={value.buyVega ?? ""} onChange={set("buyVega")} />
          </div>
          <div>
            <label className="label">卖腿 Vega（近月，可选，链上数值，系统自动按Short翻号）</label>
            <input className="input" type="number" step="0.01" value={value.sellVega ?? ""} onChange={set("sellVega")} />
          </div>

          <div>
            <label className="label">近月卖腿 DTE（建议）</label>
            <input className="input" type="number" value={value.sellDTE ?? ""} onChange={set("sellDTE")} />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-center mt-2">
        <button className="btn" onClick={()=>onFill("Up")}>填充示例（Up/PMCC）</button>
        <button className="btn" onClick={()=>onFill("Sideways")}>填充示例（Sideways/PutDiag）</button>
        <button className="btn" onClick={()=>onFill("Down")}>填充示例（Down/BearCall）</button>
      </div>

      <div className="muted mt-2">
        说明：卖腿（近月）你只需填“期权链上的希腊值”。系统会自动把它视为 <b>做空</b>（即把 Δ/Θ/Vega 乘以 -1）并计入<strong>净</strong>Greeks。
      </div>
    </div>
  );
}
