/* ==========================================
   CRYPTOVISION PRO — Pattern Detection
   + Signal Generation
   ========================================== */

// ---- Candlestick Pattern Detection ----
function detectPatterns() {
  if (!APP.candles.length || !APP.indicators.patterns) {
    document.getElementById('pattern-tags').innerHTML = '';
    return;
  }
  const c = APP.candles;
  const len = c.length;
  if (len < 3) return;

  const detected = [];
  const markers  = [];

  const bodySize  = candle => Math.abs(candle.close - candle.open);
  const topWick   = candle => candle.high - Math.max(candle.close, candle.open);
  const botWick   = candle => Math.min(candle.close, candle.open) - candle.low;
  const range     = candle => candle.high - candle.low;

  // Check last 10 candles for patterns
  for (let i = Math.max(2, len - 10); i < len; i++) {
    const cur  = c[i];
    const prev = c[i-1];
    const prev2= i >= 2 ? c[i-2] : null;
    const body  = bodySize(cur);
    const rng   = range(cur);
    const top   = topWick(cur);
    const bot   = botWick(cur);
    const isBull = cur.close > cur.open;
    const isBear = cur.close < cur.open;

    // Doji
    if (body / rng < 0.1 && rng > 0) {
      detected.push({ name: 'Doji', sentiment:'neutral', idx: i });
      markers.push({ time: cur.time, position:'aboveBar', color:'#ffd600', shape:'circle', text:'Doji' });
    }
    // Hammer
    if (isBull && bot >= body*2 && top < body*0.5) {
      detected.push({ name: 'Hammer', sentiment:'bullish', idx: i });
      markers.push({ time: cur.time, position:'belowBar', color:'#00e676', shape:'arrowUp', text:'Hammer' });
    }
    // Shooting Star
    if (isBear && top >= body*2 && bot < body*0.5) {
      detected.push({ name: 'Shooting Star', sentiment:'bearish', idx: i });
      markers.push({ time: cur.time, position:'aboveBar', color:'#ff1744', shape:'arrowDown', text:'Star' });
    }
    // Bullish Engulfing
    if (i > 0 && prev.close < prev.open && isBull && cur.open < prev.close && cur.close > prev.open) {
      detected.push({ name: 'Bullish Engulfing', sentiment:'bullish', idx: i });
      markers.push({ time: cur.time, position:'belowBar', color:'#00e676', shape:'arrowUp', text:'Bull Eng' });
    }
    // Bearish Engulfing
    if (i > 0 && prev.close > prev.open && isBear && cur.open > prev.close && cur.close < prev.open) {
      detected.push({ name: 'Bearish Engulfing', sentiment:'bearish', idx: i });
      markers.push({ time: cur.time, position:'aboveBar', color:'#ff1744', shape:'arrowDown', text:'Bear Eng' });
    }
    // Morning Star
    if (prev2 && i >= 2) {
      const p2Body = bodySize(prev2);
      const p1Body = bodySize(prev);
      if (prev2.close < prev2.open && p2Body > rng * 0.5 && p1Body < p2Body * 0.3 && isBull && cur.close > (prev2.open + prev2.close) / 2) {
        detected.push({ name: 'Morning Star', sentiment:'bullish', idx: i });
        markers.push({ time: cur.time, position:'belowBar', color:'#06ffa5', shape:'arrowUp', text:'Morning Star' });
      }
    }
    // Evening Star
    if (prev2 && i >= 2) {
      const p2Body = bodySize(prev2);
      const p1Body = bodySize(prev);
      if (prev2.close > prev2.open && p2Body > rng * 0.5 && p1Body < p2Body * 0.3 && isBear && cur.close < (prev2.open + prev2.close) / 2) {
        detected.push({ name: 'Evening Star', sentiment:'bearish', idx: i });
        markers.push({ time: cur.time, position:'aboveBar', color:'#ec4899', shape:'arrowDown', text:'Evening Star' });
      }
    }
    // Inverted Hammer
    if (isBull && top >= body * 2 && bot < body * 0.5 && prev.close < prev.open) {
      detected.push({ name: 'Inverted Hammer', sentiment:'bullish', idx: i });
      markers.push({ time: cur.time, position:'belowBar', color:'#00d4ff', shape:'arrowUp', text:'Inv Hmr' });
    }
    // Hanging Man
    if (isBear && bot >= body * 2 && top < body * 0.5 && prev.close > prev.open) {
      detected.push({ name: 'Hanging Man', sentiment:'bearish', idx: i });
      markers.push({ time: cur.time, position:'aboveBar', color:'#f59e0b', shape:'arrowDown', text:'Hang Man' });
    }
  }

  // Apply markers to chart
  APP.patternMarkers = markers;
  if (APP.indicators.patterns) APP.candleSeries.setMarkers(markers);
  else APP.candleSeries.setMarkers([]);

  // Render pattern tags
  const tagsEl = document.getElementById('pattern-tags');
  if (!detected.length) {
    tagsEl.innerHTML = '<span class="pattern-tag neutral">No patterns detected</span>';
    return;
  }
  // Unique pattern names
  const unique = [...new Set(detected.map(d => d.name))];
  tagsEl.innerHTML = unique.map(name => {
    const p = detected.find(d => d.name === name);
    return `<span class="pattern-tag ${p.sentiment}">${name}</span>`;
  }).join('');

  // Store for signal generation
  APP.detectedPatterns = detected;
  checkSignals();
}

// ---- Signal Generation ----
function checkSignals() {
  if (!APP.candles.length) return;
  const last = APP.candles[APP.candles.length - 1];
  const price = last.close;
  const signals = [];
  const rsiEl   = document.getElementById('rsi-value');
  const rsi     = parseFloat(rsiEl.textContent) || 50;

  // Pattern-based signals
  const bullishPatterns = ['Hammer','Bullish Engulfing','Morning Star','Inverted Hammer'];
  const bearishPatterns = ['Shooting Star','Bearish Engulfing','Evening Star','Hanging Man'];
  const bPatterns = (APP.detectedPatterns || []).filter(p => bullishPatterns.includes(p.name) && p.idx === APP.candles.length - 1);
  const rPatterns = (APP.detectedPatterns || []).filter(p => bearishPatterns.includes(p.name) && p.idx === APP.candles.length - 1);

  // S/R bounce signals
  const nearSupport    = APP.srLevels.find(l => l.type.includes('support')    && price > l.price && ((price - l.price) / l.price) < 0.008);
  const nearResistance = APP.srLevels.find(l => l.type.includes('resistance') && l.price > price && ((l.price - price) / price) < 0.008);

  // BUY conditions
  if (bPatterns.length && (nearSupport || rsi < 35)) {
    signals.push({
      type:   'buy',
      reason: bPatterns[0].name + (nearSupport ? ' near support' : ' + oversold RSI'),
      price,
      time:   new Date().toLocaleTimeString(),
    });
  }
  // SELL conditions
  if (rPatterns.length && (nearResistance || rsi > 65)) {
    signals.push({
      type:   'sell',
      reason: rPatterns[0].name + (nearResistance ? ' near resistance' : ' + overbought RSI'),
      price,
      time:   new Date().toLocaleTimeString(),
    });
  }
  // RSI-only oversold/overbought
  if (rsi < 28 && !signals.find(s=>s.type==='buy')) {
    signals.push({ type:'buy', reason:'RSI Oversold (' + rsi.toFixed(1) + ')', price, time: new Date().toLocaleTimeString() });
  }
  if (rsi > 72 && !signals.find(s=>s.type==='sell')) {
    signals.push({ type:'sell', reason:'RSI Overbought (' + rsi.toFixed(1) + ')', price, time: new Date().toLocaleTimeString() });
  }
  // SMC Order Block signal
  if (APP.smcData.orderBlocks) {
    const bullOB = APP.smcData.orderBlocks.find(ob => ob.type==='bullish' && price >= ob.low * 0.998 && price <= ob.high * 1.002);
    const bearOB = APP.smcData.orderBlocks.find(ob => ob.type==='bearish' && price >= ob.low * 0.998 && price <= ob.high * 1.002);
    if (bullOB) signals.push({ type:'buy',  reason:'Price in Bullish Order Block', price, time: new Date().toLocaleTimeString() });
    if (bearOB) signals.push({ type:'sell', reason:'Price in Bearish Order Block', price, time: new Date().toLocaleTimeString() });
  }

  if (signals.length) {
    signals.forEach(sig => addSignal(sig));
    showSignalBanner(signals[0]);
  } else {
    document.getElementById('signal-banner').classList.add('hidden');
  }
}

function addSignal(sig) {
  // Prevent duplicate signals
  const key = sig.type + sig.reason;
  if (APP.signals.find(s => s.type+s.reason === key)) return;
  APP.signals.unshift(sig);
  if (APP.signals.length > 20) APP.signals.pop();

  const list = document.getElementById('signals-list');
  if (list.querySelector('.empty-state')) list.innerHTML = '';

  const el = document.createElement('div');
  el.className = `signal-entry ${sig.type}`;
  el.innerHTML = `
    <div class="signal-entry-header">
      <span class="signal-entry-type ${sig.type}">${sig.type.toUpperCase()}</span>
      <span class="signal-entry-time">${sig.time}</span>
    </div>
    <div class="signal-entry-reason">${sig.reason}</div>
    <div class="signal-entry-price">${formatPrice(sig.price)}</div>`;
  list.insertBefore(el, list.firstChild);
  if (list.children.length > 10) list.removeChild(list.lastChild);
}

function showSignalBanner(sig) {
  const banner = document.getElementById('signal-banner');
  const content = document.getElementById('signal-content');
  banner.classList.remove('hidden','buy','sell');
  banner.classList.add(sig.type);
  content.innerHTML = `
    <span class="signal-tag ${sig.type}">${sig.type === 'buy' ? '🚀 BUY SIGNAL' : '⚠️ SELL SIGNAL'}</span>
    <span class="signal-reason">${sig.reason}</span>
    <span class="signal-price">${formatPrice(sig.price)}</span>`;
}
