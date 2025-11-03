// v2.3.8 — auto convert near-month SELL leg to position Greeks (multiply by -1)
export type Trend = "Up" | "Sideways" | "Down";
export type Leg = { label?:string; kind:"Call"|"Put"; side:"Long"|"Short"; delta:number; theta:number; vega?:number; dte?:number; };
export type Inputs = {
  trend: Trend; earningsDays?: number; nearAtmIV: number; farAtmIV: number;
  buyDelta: number; sellDelta: number; buyTheta: number; sellTheta: number;
  buyVega?: number; sellVega?: number; sellDTE?: number; hedges?: Leg[];
};
export type Settings = { wTrend:number; wDelta:number; wTheta:number; wIV:number; wEarningsPenalty:number; thrOpen:number; thrSmall:number; };
export const defaultSettings: Settings = { wTrend:30, wDelta:25, wTheta:25, wIV:20, wEarningsPenalty:15, thrOpen:80, thrSmall:60 };
export type StrategyKey = "PMCC_CallDiagonal"|"PutDiagonal"|"BearCallSpread"|"BullPutSpread"|"LongPut"|"LongCall"|"CustomCombo"|"Wait";
export type StrategyDoc = { title:string; summary:string; market:string; management:string; exit:string; extra?:string; };
export type Result = {
  recommended: StrategyKey; side:"Call"|"Put"|"Neutral"; score:number; advice:"open"|"small"|"wait";
  netDelta:number; netTheta:number; netVega?:number; ivStructure:number; warnings:string[]; adjustments:string[]; comboLabel?:string; explanation:string;
  docs: Record<StrategyKey, StrategyDoc>;
};
export function toNum(n:any, d=0){ const v = typeof n === "number" ? n : parseFloat(n); return Number.isFinite(v)? v : d; }

export const STRATEGY_DOCS: Record<StrategyKey, StrategyDoc> = {
  PMCC_CallDiagonal:{ title:"PMCC / Call Diagonal", summary:"远月深ITM Call（Δ≈0.75–0.85）+ 近月卖 OTM Call（Δ≈0.20–0.35），涨能赚、横盘也赚；Θ>0。",
    market:"Up；近月 ATM IV ≥ 远月 ATM IV；IVR 30~70。",
    management:"短腿 Δ>0.45 → 上移/展期；DTE≤10 且 Δ<0.15 → 回补；财报前3–5天回补短腿。", exit:"净Θ/净Δ转负或关键位失守 → 减/平；逼近短腿 → 上移。"},
  PutDiagonal:{ title:"Put Diagonal", summary:"买远月 Put + 卖近月 Put；震荡/偏弱收租。",
    market:"Down 或 Sideways 偏弱；近月 ATM IV ≥ 远月 ATM IV。",
    management:"短腿 |Δ|>0.45 → 上移/展期；DTE≤10 且 |Δ|<0.15 → 回补。", exit:"趋势转强、净Δ转正 → 平/转 PMCC。"},
  BearCallSpread:{ title:"Bear Call Spread", summary:"信用看跌；Θ>0、Δ<0；下行/缓跌。", market:"Down；IVR 中高。",
    management:"短腿 Δ>0.45 → 上移保护/展期；盈利≥50–70% 了结。", exit:"强势突破短腿 → 止损/调整。"},
  BullPutSpread:{ title:"Bull Put Spread", summary:"信用看涨；Θ>0、Δ>0；上行/缓升。", market:"Up 或 Sideways 偏强；IVR 中高。",
    management:"短腿 Δ>0.45 → 下移保护/展期；盈利≥50–70% 了结。", exit:"有效跌破支撑 → 调整/止损。"},
  LongPut:{ title:"Long Put", summary:"Δ<0、Θ<0、Vega>0；短持。", market:"转弱或事件下行；IVR不宜过高。", management:"达标止盈/事件前减仓；Θ过快改Spread。", exit:"方向失效/Θ过快 → 止损。" },
  LongCall:{ title:"Long Call", summary:"Δ>0、Θ<0、Vega>0；短持。", market:"转强/突破；IVR不宜过高。", management:"达标止盈；可转PMCC长腿。", exit:"方向失效/Θ过快 → 止损。" },
  CustomCombo:{ title:"自定义组合", summary:"基础策略 + 1–2条对冲腿；净Greeks=叠加。", market:"依策略而定。",
    management:"短腿 Δ>0.45 上移/展期；净Θ≤0 缩短DTE/靠近ATM；对冲腿盈利≥50% 止盈。", exit:"基础策略退出信号 + 对冲腿独立止盈/止损。" },
  Wait:{ title:"等待", summary:"结构不利或事件前风险不对称。", market:"不确定/不利。", management:"调整DTE/行权或切换策略。", exit:"—"}
};

function baseScore(t:Trend, netDelta:number, netTheta:number, ivStructure:number, earn:number, nearIV:number, farIV:number, s:Settings){
  let score = 0;
  if (t==="Up") score += s.wTrend; else if (t==="Sideways") score += Math.round(s.wTrend*2/3); else score += Math.round(s.wTrend/3);
  if (netDelta>0) score += s.wDelta; if (netTheta>0) score += s.wTheta; if (ivStructure>0) score += s.wIV;
  if (earn<=5 && nearIV>farIV && nearIV>=60) score -= s.wEarningsPenalty;
  return Math.max(0, Math.min(100, score));
}

function signed(v:number, side:"Long"|"Short"){ return side==="Short" ? -v : v; }

export function compute(inputs:Inputs, settings:Settings){
  const t = inputs.trend;
  const earn = toNum(inputs.earningsDays, 999);
  const nearIV = toNum(inputs.nearAtmIV), farIV = toNum(inputs.farAtmIV);
  const ivStructure = nearIV - farIV;

  // Convert SELL leg from option-chain Greek (contract Greek) to *position* Greek by multiplying -1:
  const buyDelta = toNum(inputs.buyDelta), sellDeltaPos = -toNum(inputs.sellDelta);
  const buyTheta = toNum(inputs.buyTheta), sellThetaPos = -toNum(inputs.sellTheta);
  const buyVega  = toNum(inputs.buyVega, 0), sellVegaPos  = -toNum(inputs.sellVega, 0);

  let netDelta = buyDelta + sellDeltaPos;
  let netTheta = buyTheta + sellThetaPos;
  let netVega  = buyVega  + sellVegaPos;

  // Hedges: user chooses Long/Short, so convert via signed()
  for (const leg of (inputs.hedges ?? [])){
    const hasD = Number.isFinite((leg as any).delta);
    const hasT = Number.isFinite((leg as any).theta);
    const hasV = Number.isFinite((leg as any).vega);
    if (hasD) netDelta += signed(toNum(leg.delta), leg.side);
    if (hasT) netTheta += signed(toNum(leg.theta), leg.side);
    if (hasV) netVega  += signed(toNum(leg.vega as number), leg.side);
  }

  // Recommendation (unchanged high level)
  let recommended:StrategyKey = "Wait"; let side:"Call"|"Put"|"Neutral" = "Neutral"; let comboLabel:string|undefined;
  const hedges = inputs.hedges ?? [];
  const hasLongPut  = hedges.some(h=>h.kind==="Put"  && h.side==="Long");
  const hasShortPut = hedges.some(h=>h.kind==="Put"  && h.side==="Short");
  const hasLongCall = hedges.some(h=>h.kind==="Call" && h.side==="Long");
  const hasShortCall= hedges.some(h=>h.kind==="Call" && h.side==="Short");

  if (hedges.length===0){
    if (t==="Up" && netDelta>0 && netTheta>0 && ivStructure>0){ recommended="PMCC_CallDiagonal"; side="Call"; }
    else if (t==="Sideways" && netTheta>0 && ivStructure>0 && Math.abs(netDelta)<=0.2){ recommended="PutDiagonal"; side="Put"; }
    else if (t==="Down" && netTheta>0){ recommended="BearCallSpread"; side="Call"; if (netDelta<0 && ivStructure>0){ recommended="PutDiagonal"; side="Put"; } }
    else if (t==="Up" && netTheta<=0 && netDelta>0){ recommended="LongCall"; side="Call"; }
    else if (t==="Down" && netTheta<=0 && netDelta<0){ recommended="LongPut"; side="Put"; }
    else { recommended="Wait"; }
  }else{
    if (t==="Up" && ivStructure>0){ recommended="CustomCombo"; side="Call";
      comboLabel = hasLongPut? "PMCC/CallDiag + Long Put" : hasShortPut? "PMCC/CallDiag + Short Put"
                : hasShortCall? "Bull Put/PMCC + Short Call" : hasLongCall? "Bull Put/PMCC + Long Call" : "Call 侧组合"; }
    else if (t==="Down"){ recommended="CustomCombo"; side="Put";
      comboLabel = hasLongPut? "PutDiag/BearCall + Long Put" : hasShortPut? "BearCall/PutDiag + Short Put"
                : hasShortCall? "BearCall + Short Call" : hasLongCall? "PutDiag + Long Call" : "Put 侧组合"; }
    else { recommended="CustomCombo"; side = Math.sign(netDelta)>=0 ? "Call":"Put"; comboLabel="中性/震荡：自定义组合"; }
  }

  const score = baseScore(t, netDelta, netTheta, ivStructure, earn, nearIV, farIV, settings);
  let advice:"open"|"small"|"wait" = "wait"; if (score>=settings.thrOpen) advice="open"; else if (score>=settings.thrSmall) advice="small";

  const warnings:string[] = [];
  if (ivStructure<=0) warnings.push("IV 结构差 ≤ 0：近月不比远月贵，不利于 Diagonal/PMCC。");
  if (netTheta<=0) warnings.push("净Θ ≤ 0：时间在耗损，收租效率差。");
  if (earn<=5 && nearIV>=60) warnings.push("财报前 5 天且近月 IV 很高：优先回补短腿或缩小仓位。");

  const adjustments:string[] = [];
  if (Math.abs(netDelta)>0.65) adjustments.push("净Δ>0.65：考虑用对冲腿降低方向暴露，或让短腿更靠近 ATM。");
  if (Math.abs(netDelta)<0.2 && recommended!=="PutDiagonal") adjustments.push("净Δ过低：若想放大方向收益，可减少对冲腿或让长腿更 ITM。");
  if (hedges.length>0) adjustments.push("对冲腿盈利≥50% 时可止盈；若净Θ转负或错向，先处理对冲腿。");

  const explanation = `卖腿Greeks已自动按Short翻号。趋势=${t}；净Δ=${netDelta.toFixed(2)}；净Θ=${netTheta.toFixed(2)}；净Vega=${netVega.toFixed(2)}；IV结构差(近-远)=${ivStructure.toFixed(2)}；评分=${score.toFixed(0)}；阈值=[开仓≥${settings.thrOpen}，小仓≥${settings.thrSmall}]。`;

  return { recommended, side, score, advice, netDelta, netTheta, netVega, ivStructure, warnings, adjustments, comboLabel, explanation, docs: STRATEGY_DOCS } as Result;
}
