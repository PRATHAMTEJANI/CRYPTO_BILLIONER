/* ==========================================
   CRYPTOVISION PRO — Support/Resistance
   + Fibonacci + Smart Money Concepts
   ========================================== */

// ---- Support & Resistance ----
function computeAndDrawSR() {
  if (!APP.candles.length || !APP.indicators.sr) {
    clearSRLines(); updateLevelsPanel([]); return;
  }
  const levels = detectSRLevels(APP.candles);
  APP.srLevels = levels;
  clearSRLines();
  drawSRLines(levels);
  updateLevelsPanel(levels);
}

function detectSRLevels(candles) {
  const tolerance = 0.002; // 0.2% price cluster
  const highs = candles.map(c => c.high);
  const lows  = candles.map(c => c.low);
  const lastClose = candles[candles.length - 1].close;

  const cluster = (arr, isHigh) => {
    const sorted = [...arr].sort((a,b) => a-b);
    const clusters = [];
    for (const price of sorted) {
      const existing = clusters.find(cl => Math.abs(cl.price - price) / cl.price < tolerance);
      if (existing) { existing.touches++; existing.price = (existing.price + price)/2; }
      else clusters.push({ price, touches: 1, isHigh });
    }
    return clusters.filter(cl => cl.touches >= 2);
  };

  const supClusters = cluster(lows,  false);
  const resClusters = cluster(highs, true);

  const levels = [];
  supClusters.forEach(cl => {
    if (cl.price < lastClose) {
      const isHard = cl.touches >= 3;
      levels.push({ price: cl.price, type: isHard ? 'hard-support' : 'support', touches: cl.touches });
    }
  });
  resClusters.forEach(cl => {
    if (cl.price > lastClose) {
      const isHard = cl.touches >= 3;
      levels.push({ price: cl.price, type: isHard ? 'hard-resistance' : 'resistance', touches: cl.touches });
    }
  });

  // Sort by distance to current price
  return levels.sort((a,b) => Math.abs(a.price - lastClose) - Math.abs(b.price - lastClose)).slice(0, 12);
}

function clearSRLines() {
  APP.srLines.forEach(l => { try { APP.chart.removePriceLine(l); } catch(e){} });
  APP.srLines = [];
}

function drawSRLines(levels) {
  levels.forEach(lv => {
    const isHard     = lv.type.startsWith('hard');
    const isSupport  = lv.type.includes('support');
    const color      = isSupport ? '#00e676' : '#ff1744';
    const lineWidth  = isHard ? 2 : 1;
    const lineStyle  = isHard ? 0 : 2; // solid vs dashed
    const line = APP.candleSeries.createPriceLine({
      price:     lv.price,
      color,
      lineWidth,
      lineStyle,
      axisLabelVisible: true,
      title: isHard ? (isSupport ? '⚡ HARD SUP' : '⚡ HARD RES') : (isSupport ? 'SUP' : 'RES'),
    });
    APP.srLines.push(line);
  });
}

function updateLevelsPanel(levels) {
  const el = document.getElementById('levels-list');
  if (!levels.length) { el.innerHTML = '<div class="empty-state">No levels detected</div>'; return; }
  const lastClose = APP.candles.length ? APP.candles[APP.candles.length-1].close : 0;
  el.innerHTML = levels.slice(0,8).map(lv => {
    const dist = ((Math.abs(lv.price - lastClose) / lastClose) * 100).toFixed(2);
    const label = lv.type === 'hard-support' ? 'HARD SUP' : lv.type === 'hard-resistance' ? 'HARD RES' : lv.type === 'support' ? 'SUPPORT' : 'RESIST';
    return `<div class="level-item ${lv.type}">
      <span class="level-label">${label}</span>
      <span class="level-price">${formatPrice(lv.price)}</span>
      <span class="level-touches">${lv.touches}x · ${dist}%</span>
    </div>`;
  }).join('');
}

// ---- Fibonacci Retracement ----
function updateFibLevels() {
  if (!APP.candles.length) return;
  clearFibLines();
  if (!APP.indicators.fib) { document.getElementById('fib-list').innerHTML = '<div class="empty-state">Disabled</div>'; return; }

  const recent = APP.candles.slice(-80);
  const high = Math.max(...recent.map(c => c.high));
  const low  = Math.min(...recent.map(c => c.low));
  const range = high - low;

  const ratios = [
    { r: 0,     label: '0%',    color: '#ff1744' },
    { r: 0.236, label: '23.6%', color: '#ec4899' },
    { r: 0.382, label: '38.2%', color: '#f59e0b' },
    { r: 0.5,   label: '50%',   color: '#ffd600' },
    { r: 0.618, label: '61.8%', color: '#06ffa5' },
    { r: 0.786, label: '78.6%', color: '#00d4ff' },
    { r: 1,     label: '100%',  color: '#00e676' },
  ];

  const fibLines = ratios.map(fib => {
    const price = high - fib.r * range;
    const line  = APP.candleSeries.createPriceLine({
      price,
      color:             fib.color + '99',
      lineWidth:         1,
      lineStyle:         3,
      axisLabelVisible:  true,
      title:             `Fib ${fib.label}`,
    });
    return { line, price, ...fib };
  });

  APP.fibLines = fibLines.map(f => f.line);

  const el = document.getElementById('fib-list');
  el.innerHTML = fibLines.map(fib => `
    <div class="fib-item" style="border-left-color:${fib.color}">
      <span class="fib-level" style="color:${fib.color}">${fib.label}</span>
      <span class="fib-price">${formatPrice(fib.price)}</span>
    </div>`).join('');
}

function clearFibLines() {
  APP.fibLines.forEach(l => { try { APP.candleSeries.removePriceLine(l); } catch(e){} });
  APP.fibLines = [];
}

// ---- Smart Money Concepts ----
function detectSMC() {
  if (!APP.candles.length || !APP.indicators.smc) {
    updateSMCPanel({ ob:[], fvg:[], bos:[], choch:[], liq:[], stophunt:[] }); return;
  }
  const candles = APP.candles;
  const orderBlocks = detectOrderBlocks(candles);
  const fvgZones    = detectFVG(candles);
  const bosChoch    = detectBOSCHOCH(candles);
  const liqZones    = detectLiquidityZones(candles);
  const stopHunts   = detectStopHunts(candles);

  APP.smcData = { orderBlocks, fvgZones, bosChoch, liqZones, stopHunts };
  drawSMCOnChart();
  updateSMCPanel({ ob: orderBlocks, fvg: fvgZones, bos: bosChoch.filter(b=>b.type==='BOS'), choch: bosChoch.filter(b=>b.type==='CHOCH'), liq: liqZones, stophunt: stopHunts });
}

function detectOrderBlocks(candles) {
  const obs = [];
  for (let i = 2; i < candles.length - 1; i++) {
    const prev = candles[i-1], curr = candles[i], next = candles[i+1];
    // Bullish OB: bearish candle followed by strong bullish move up
    if (prev.close < prev.open && curr.close > curr.open && curr.close > prev.high) {
      obs.push({ type:'bullish', high: prev.high, low: prev.low, time: prev.time, index: i-1 });
    }
    // Bearish OB: bullish candle followed by strong bearish move down
    if (prev.close > prev.open && curr.close < curr.open && curr.close < prev.low) {
      obs.push({ type:'bearish', high: prev.high, low: prev.low, time: prev.time, index: i-1 });
    }
  }
  return obs.slice(-6);
}

function detectFVG(candles) {
  const fvgs = [];
  for (let i = 2; i < candles.length; i++) {
    const c1 = candles[i-2], c3 = candles[i];
    // Bullish FVG: gap between c1 high and c3 low
    if (c3.low > c1.high) {
      fvgs.push({ type:'bullish', high: c3.low, low: c1.high, time: candles[i-1].time });
    }
    // Bearish FVG: gap between c1 low and c3 high
    if (c3.high < c1.low) {
      fvgs.push({ type:'bearish', high: c1.low, low: c3.high, time: candles[i-1].time });
    }
  }
  return fvgs.slice(-4);
}

function detectBOSCHOCH(candles) {
  const results = [];
  const swingHigh = [], swingLow = [];
  for (let i = 2; i < candles.length - 2; i++) {
    if (candles[i].high > candles[i-1].high && candles[i].high > candles[i-2].high &&
        candles[i].high > candles[i+1].high && candles[i].high > candles[i+2].high) {
      swingHigh.push({ price: candles[i].high, time: candles[i].time, idx: i });
    }
    if (candles[i].low < candles[i-1].low && candles[i].low < candles[i-2].low &&
        candles[i].low  < candles[i+1].low && candles[i].low < candles[i+2].low) {
      swingLow.push({ price: candles[i].low, time: candles[i].time, idx: i });
    }
  }
  // BOS: break above last swing high (bullish) or below last swing low (bearish)
  if (swingHigh.length >= 2) {
    const last2 = swingHigh.slice(-2);
    if (candles[candles.length-1].close > last2[0].price) {
      results.push({ type: 'BOS', direction: 'bullish', price: last2[0].price, time: candles[candles.length-1].time });
    }
  }
  if (swingLow.length >= 2) {
    const last2 = swingLow.slice(-2);
    if (candles[candles.length-1].close < last2[0].price) {
      results.push({ type: 'BOS', direction: 'bearish', price: last2[0].price, time: candles[candles.length-1].time });
    }
  }
  // CHOCH: when trend shifts
  if (swingHigh.length && swingLow.length) {
    const lastH = swingHigh[swingHigh.length-1];
    const lastL = swingLow[swingLow.length-1];
    if (lastL.idx > lastH.idx && candles[candles.length-1].close > lastH.price) {
      results.push({ type:'CHOCH', direction:'bullish', price: lastH.price, time: candles[candles.length-1].time });
    } else if (lastH.idx > lastL.idx && candles[candles.length-1].close < lastL.price) {
      results.push({ type:'CHOCH', direction:'bearish', price: lastL.price, time: candles[candles.length-1].time });
    }
  }
  return results;
}

function detectLiquidityZones(candles) {
  const highs = candles.map(c=>c.high).sort((a,b)=>b-a).slice(0,5);
  const lows  = candles.map(c=>c.low).sort((a,b)=>a-b).slice(0,5);
  return { sellSide: highs, buySide: lows };
}

function detectStopHunts(candles) {
  const hunts = [];
  for (let i = 5; i < candles.length; i++) {
    const prev5 = candles.slice(i-5, i);
    const highOf5 = Math.max(...prev5.map(c=>c.high));
    const lowOf5  = Math.min(...prev5.map(c=>c.low));
    const curr = candles[i];
    // Wick above recent high then close below → stop hunt
    if (curr.high > highOf5 * 1.002 && curr.close < highOf5) {
      hunts.push({ type:'bearish', price: curr.high, time: curr.time });
    }
    // Wick below recent low then close above → stop hunt
    if (curr.low < lowOf5 * 0.998 && curr.close > lowOf5) {
      hunts.push({ type:'bullish', price: curr.low, time: curr.time });
    }
  }
  return hunts.slice(-3);
}

function drawSMCOnChart() {
  // Clear previous shapes
  APP.smcShapes.forEach(l => { try { APP.candleSeries.removePriceLine(l); } catch(e){} });
  APP.smcShapes = [];

  if (!APP.indicators.smc) return;
  const { orderBlocks, fvgZones, bosChoch } = APP.smcData;

  // Draw Order Blocks
  orderBlocks.forEach(ob => {
    const midPrice = (ob.high + ob.low) / 2;
    const l = APP.candleSeries.createPriceLine({
      price: midPrice,
      color: ob.type === 'bullish' ? 'rgba(0,230,118,0.7)' : 'rgba(255,23,68,0.7)',
      lineWidth: 2, lineStyle: 0,
      axisLabelVisible: true,
      title: ob.type === 'bullish' ? '🟢 Bull OB' : '🔴 Bear OB',
    });
    APP.smcShapes.push(l);
  });

  // Draw FVG zones
  fvgZones.forEach(fvg => {
    const midPrice = (fvg.high + fvg.low) / 2;
    const l = APP.candleSeries.createPriceLine({
      price: midPrice,
      color: fvg.type === 'bullish' ? 'rgba(6,255,165,0.5)' : 'rgba(245,158,11,0.5)',
      lineWidth: 1, lineStyle: 3,
      axisLabelVisible: true,
      title: fvg.type === 'bullish' ? '↑ FVG' : '↓ FVG',
    });
    APP.smcShapes.push(l);
  });

  // Draw BOS/CHOCH
  bosChoch.forEach(b => {
    const l = APP.candleSeries.createPriceLine({
      price: b.price,
      color: b.direction === 'bullish' ? 'rgba(0,212,255,0.8)' : 'rgba(236,72,153,0.8)',
      lineWidth: 2, lineStyle: 1,
      axisLabelVisible: true,
      title: `${b.type} ${b.direction === 'bullish' ? '▲' : '▼'}`,
    });
    APP.smcShapes.push(l);
  });
}

function updateSMCPanel(data) {
  document.getElementById('smc-ob-count').textContent   = data.ob.length;
  document.getElementById('smc-fvg-count').textContent  = data.fvg.length;
  document.getElementById('smc-bos-count').textContent  = data.bos.length;
  document.getElementById('smc-choch-count').textContent= data.choch.length;

  const bullOB = data.ob.filter(o=>o.type==='bullish');
  const bearOB = data.ob.filter(o=>o.type==='bearish');
  document.getElementById('bullish-ob').textContent = bullOB.length ? formatPrice(bullOB[bullOB.length-1].low) + '–' + formatPrice(bullOB[bullOB.length-1].high) : 'None';
  document.getElementById('bearish-ob').textContent = bearOB.length ? formatPrice(bearOB[bearOB.length-1].low) + '–' + formatPrice(bearOB[bearOB.length-1].high) : 'None';
  document.getElementById('liq-zones').textContent  = data.liq?.sellSide ? `${data.liq.sellSide.length} sell / ${data.liq.buySide.length} buy` : '--';
  document.getElementById('stop-hunt').textContent  = data.stophunt.length ? data.stophunt[data.stophunt.length-1].type + ' hunt' : 'None';
}
