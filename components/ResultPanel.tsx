"use client";
import React from "react";
import clsx from "clsx";
import type { Result } from "../utils/calculations";

export default function ResultPanel({ result }:{ result: Result }) {
  const badge = clsx("pill", {
    "pill-ok": result.advice === "open",
    "pill-warn": result.advice === "small",
    "pill-bad": result.advice === "wait"
  });

  const nameMap: Record<string,string> = {
    PMCC_CallDiagonal: "PMCC / Call Diagonal",
    PutDiagonal: "Put Diagonal",
    BearCallSpread: "Bear Call Spread",
    BullPutSpread: "Bull Put Spread",
    LongPut: "Long Put",
    LongCall: "Long Call",
    CustomCombo: "自定义组合",
    Wait: "等待 / 结构不理想"
  };

  const doc = result.docs[result.recommended];

  return (
    <div className="card flex flex-col gap-3">
      <h2 className="text-lg font-semibold">② 输出</h2>

      <div className="space-y-1">
        <div>推荐端别：<strong>{result.side}</strong></div>
        <div>推荐策略：<span className={badge}>{nameMap[result.recommended]}</span></div>
        {result.comboLabel && <div>组合识别：<span className="inline-block border rounded-full px-2 py-0.5 text-xs">{result.comboLabel}</span></div>}
        <div>开仓建议：<span className={badge}>
          {result.advice === "open" ? "✅ 强势开仓" : result.advice === "small" ? "⚙️ 小仓观察" : "⚠️ 等待结构修复"}
        </span></div>
        <div>净 Delta：<strong>{result.netDelta.toFixed(2)}</strong></div>
        <div>净 Theta：<strong>{result.netTheta.toFixed(2)}</strong></div>
        {Number.isFinite(result.netVega ?? NaN) && <div>净 Vega：<strong>{result.netVega!.toFixed(2)}</strong></div>}
        <div>IV 结构差（近-远）：<strong>{result.ivStructure.toFixed(2)}%</strong></div>
      </div>

      {result.warnings.length>0 && <div className="mt-2"><div className="font-semibold">⚠️ 风险提示</div><ul className="list-disc pl-5 text-slate-400">{result.warnings.map((w,i)=>(<li key={i}>{w}</li>))}</ul></div>}
      {result.adjustments.length>0 && <div className="mt-2"><div className="font-semibold">🔧 调整/移仓提示</div><ul className="list-disc pl-5 text-slate-400">{result.adjustments.map((a,i)=>(<li key={i}>{a}</li>))}</ul></div>}

      <div className="mt-3">
        <label className="label">解释</label>
        <textarea readOnly className="w-full min-h-[96px]" value={result.explanation} />
      </div>

      <div className="mt-2 text-xs text-slate-400">
        备注：卖腿（近月）Greeks已自动按 Short 翻号（Δ/Θ/Vega × -1），以保证“链上所见即所得”的统一填法。
      </div>
    </div>
  );
}
