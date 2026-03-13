/* ==========================================
   CRYPTOVISION PRO — Chart Engine
   Candlestick, RSI, MACD, MA overlays
   ========================================== */

function initCharts() {
  const container = document.getElementById('chart-container');

  // --- Main candlestick chart ---
  APP.chart = LightweightCharts.createChart(container, {
    layout: {
      background: { color: 'transparent' },
      textColor:  '#7a91b0',
    },
    grid: {
      vertLines: { color: 'rgba(0,212,255,0.04)' },
      horzLines:  { color: 'rgba(0,212,255,0.04)' },
    },
    crosshair: {
      mode: LightweightCharts.CrosshairMode.Normal,
      vertLine: { color: 'rgba(0,212,255,0.3)', labelBackgroundColor: '#0d1f3c' },
      horzLine: { color: 'rgba(0,212,255,0.3)', labelBackgroundColor: '#0d1f3c' },
    },
    rightPriceScale: { borderColor: 'rgba(0,212,255,0.1)', textColor: '#7a91b0' },
    timeScale: { borderColor: 'rgba(0,212,255,0.1)', timeVisible: true, secondsVisible: false },
    handleScroll: true,
    handleScale: true,
  });

  APP.candleSeries = APP.chart.addCandlestickSeries({
    upColor:          '#00e676',
    downColor:        '#ff1744',
    borderUpColor:    '#00e676',
    borderDownColor:  '#ff1744',
    wickUpColor:      '#00e676',
    wickDownColor:    '#ff1744',
  });

  // MA Series
  const maColors = { 20: '#00d4ff', 50: '#f59e0b', 200: '#ec4899' };
  [20, 50, 200].forEach(p => {
    APP.maSeries[p] = APP.chart.addLineSeries({
      color: maColors[p], lineWidth: 1,
      title: `MA${p}`, lastValueVisible: true,
      priceLineVisible: false,
    });
  });

  // Volume series
  APP.volumeSeries = APP.chart.addHistogramSeries({
    color: 'rgba(0,212,255,0.2)',
    priceFormat: { type: 'volume' },
    priceScaleId: 'volume',
    scaleMargins: { top: 0.85, bottom: 0 },
  });

  // Resize observer
  const ro = new ResizeObserver(() => {
    APP.chart.applyOptions({
      width:  container.clientWidth,
      height: container.clientHeight,
    });
  });
  ro.observe(container);
  APP.chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });

  // --- RSI chart ---
  const rsiContainer = document.getElementById('rsi-chart');
  APP.rsiChart = LightweightCharts.createChart(rsiContainer, {
    layout: { background: { color: 'transparent' }, textColor: '#7a91b0' },
    grid: { vertLines: { color: 'rgba(0,212,255,0.03)' }, horzLines: { color: 'rgba(0,212,255,0.03)' } },
    rightPriceScale: { borderColor: 'rgba(0,212,255,0.08)' },
    timeScale: { borderColor: 'rgba(0,212,255,0.08)', timeVisible: false },
    crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
    handleScroll: false, handleScale: false,
  });
  APP.rsiSeries = APP.rsiChart.addLineSeries({ color: '#7c3aed', lineWidth: 1.5 });
  // RSI levels
  APP.rsiChart.addLineSeries({ color: 'rgba(255,23,68,0.4)',  lineWidth: 1, lineStyle: 2, priceLineVisible: false }).setData([]);
  APP.rsiChart.addLineSeries({ color: 'rgba(0,230,118,0.4)', lineWidth: 1, lineStyle: 2, priceLineVisible: false }).setData([]);

  const rsiRo = new ResizeObserver(() => {
    APP.rsiChart.applyOptions({ width: rsiContainer.clientWidth, height: rsiContainer.clientHeight });
  });
  rsiRo.observe(rsiContainer);

  // --- MACD chart ---
  const macdContainer = document.getElementById('macd-chart');
  APP.macdChart = LightweightCharts.createChart(macdContainer, {
    layout: { background: { color: 'transparent' }, textColor: '#7a91b0' },
    grid: { vertLines: { color: 'rgba(0,212,255,0.03)' }, horzLines: { color: 'rgba(0,212,255,0.03)' } },
    rightPriceScale: { borderColor: 'rgba(0,212,255,0.08)' },
    timeScale: { borderColor: 'rgba(0,212,255,0.08)', timeVisible: false },
    crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
    handleScroll: false, handleScale: false,
  });
  APP.macdFastSeries = APP.macdChart.addLineSeries({ color: '#00d4ff', lineWidth: 1.2 });
  APP.macdSlowSeries = APP.macdChart.addLineSeries({ color: '#ec4899', lineWidth: 1.2 });
  APP.macdHistSeries = APP.macdChart.addHistogramSeries({
    color: '#00e676', priceLineVisible: false,
  });

  const macdRo = new ResizeObserver(() => {
    APP.macdChart.applyOptions({ width: macdContainer.clientWidth, height: macdContainer.clientHeight });
  });
  macdRo.observe(macdContainer);

  // Sync time scales
  APP.chart.timeScale().subscribeVisibleLogicalRangeChange(range => {
    if (range) {
      APP.rsiChart.timeScale().setVisibleLogicalRange(range);
      APP.macdChart.timeScale().setVisibleLogicalRange(range);
    }
  });
}

// ---- Fetch Candles from Binance ----
async function loadCandles() {
  const tfMap = { '1m':'1m','5m':'5m','15m':'15m','1h':'1h','4h':'4h','1d':'1d' };
  const interval = tfMap[APP.currentTf] || '1h';
  const limit = 300;
  const url = `https://api.binance.com/api/v3/klines?symbol=${APP.currentSymbol}&interval=${interval}&limit=${limit}`;

  try {
    const res  = await fetch(url);
    const json = await res.json();
    if (!Array.isArray(json)) throw new Error('Bad response');

    APP.candles = json.map(k => ({
      time:   Math.floor(k[0] / 1000),
      open:   parseFloat(k[1]),
      high:   parseFloat(k[2]),
      low:    parseFloat(k[3]),
      close:  parseFloat(k[4]),
      volume: parseFloat(k[5]),
    }));

    APP.candleSeries.setData(APP.candles);

    // Volume
    const volData = APP.candles.map(c => ({
      time:  c.time,
      value: c.volume,
      color: c.close >= c.open ? 'rgba(0,230,118,0.15)' : 'rgba(255,23,68,0.15)',
    }));
    APP.volumeSeries.setData(volData);

    applyIndicators();
    computeAndDrawSR();
    detectSMC();
    detectPatterns();
    APP.chart.timeScale().fitContent();
    updateFibLevels();
    updateHeaderStats();
    showToast(`${APP.currentSymbol} loaded (${APP.currentTf})`, 'success');
  } catch(e) {
    showToast('Failed to load candles. Check connection.', 'error');
    console.error(e);
  }
}

// ---- Update header stats ----
function updateHeaderStats() {
  if (!APP.candles.length) return;
  const last = APP.candles[APP.candles.length - 1];
  const first = APP.candles[0];
  APP.lastPrice = last.close;
  const h24 = Math.max(...APP.candles.slice(-24).map(c => c.high));
  const l24 = Math.min(...APP.candles.slice(-24).map(c => c.low));
  const vol24 = APP.candles.slice(-24).reduce((s,c) => s + c.volume, 0);
  const chg = ((last.close - APP.candles[APP.candles.length - 2].close) / APP.candles[APP.candles.length - 2].close) * 100;

  document.getElementById('current-price').textContent = formatPrice(last.close);
  const chgEl = document.getElementById('price-change');
  chgEl.textContent = (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%';
  chgEl.className = 'price-change ' + (chg >= 0 ? 'up' : 'down');
  document.getElementById('stat-high').textContent = formatPrice(h24);
  document.getElementById('stat-low').textContent  = formatPrice(l24);
  document.getElementById('stat-vol').textContent  = formatVolume(vol24);
}

// ---- Apply Indicators ----
function applyIndicators() {
  if (!APP.candles.length) return;
  const closes = APP.candles.map(c => c.close);
  const times  = APP.candles.map(c => c.time);

  // Moving Averages
  [20, 50, 200].forEach(period => {
    const maData = [];
    for (let i = period - 1; i < closes.length; i++) {
      const avg = closes.slice(i - period + 1, i + 1).reduce((s,v) => s+v,0) / period;
      maData.push({ time: times[i], value: avg });
    }
    const visible = APP.indicators.ma;
    APP.maSeries[period].setData(visible ? maData : []);
  });

  // RSI
  const rsiData = calcRSI(closes, times, 14);
  APP.rsiSeries.setData(rsiData);
  if (rsiData.length) {
    const last = rsiData[rsiData.length-1].value.toFixed(1);
    document.getElementById('rsi-value').textContent = last;
    document.getElementById('rsi-value').style.color = last > 70 ? '#ff1744' : last < 30 ? '#00e676' : '#06ffa5';
  }

  // MACD
  const { macdLine, signalLine, histogram } = calcMACD(closes, times);
  APP.macdFastSeries.setData(macdLine);
  APP.macdSlowSeries.setData(signalLine);
  APP.macdHistSeries.setData(histogram.map(h => ({
    ...h, color: h.value >= 0 ? 'rgba(0,230,118,0.6)' : 'rgba(255,23,68,0.6)'
  })));
  if (macdLine.length) {
    const lv = macdLine[macdLine.length-1].value.toFixed(4);
    document.getElementById('macd-value').textContent = lv;
    document.getElementById('macd-value').style.color = parseFloat(lv) >= 0 ? '#00e676' : '#ff1744';
  }
}

// ---- RSI Calculation ----
function calcRSI(closes, times, period = 14) {
  if (closes.length < period + 1) return [];
  const result = [];
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i-1];
    if (diff > 0) gains += diff; else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period; i < closes.length; i++) {
    if (i > period) {
      const diff = closes[i] - closes[i-1];
      avgGain = (avgGain * (period-1) + Math.max(0,  diff)) / period;
      avgLoss = (avgLoss * (period-1) + Math.max(0, -diff)) / period;
    }
    const rs  = avgLoss === 0 ? 100 : avgGain / avgLoss;
    const rsi = 100 - 100 / (1 + rs);
    result.push({ time: times[i], value: rsi });
  }
  return result;
}

// ---- MACD Calculation ----
function calcMACD(closes, times, fast=12, slow=26, sig=9) {
  const ema = (data, p) => {
    const k = 2/(p+1), result = [];
    let prev = data.slice(0,p).reduce((s,v)=>s+v,0)/p;
    result.push(prev);
    for (let i=p;i<data.length;i++) { prev = data[i]*k + prev*(1-k); result.push(prev); }
    return result;
  };
  const toInt = t => Math.floor(Number(t));
  const fastEma = ema(closes, fast);
  const slowEma = ema(closes, slow);
  const macdRaw = slowEma.map((v,i) => fastEma[i+fast-slow] - v);
  const sigRaw  = ema(macdRaw, sig);
  const offset  = slow - 1;
  const macdLine   = macdRaw.map((v,i) => times[offset+i] !== undefined ? { time: toInt(times[offset+i]), value: v } : null).filter(Boolean);
  const signalLine = sigRaw.map((v,i)  => times[offset+sig+i] !== undefined ? { time: toInt(times[offset+sig+i]), value: v } : null).filter(Boolean);
  const histogram  = signalLine.map((s,i) => {
    const mv = macdLine[sig+i]?.value;
    return (mv !== undefined) ? { time: s.time, value: mv - s.value } : null;
  }).filter(Boolean);
  return { macdLine, signalLine, histogram };
}

// ---- Real-time price update via WebSocket ----
function connectWS() {
  if (APP.wsConn) { APP.wsConn.close(); APP.wsConn = null; }
  const sym = APP.currentSymbol.toLowerCase();
  const ws  = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${sym}@ticker/${sym}@kline_${APP.currentTf.toLowerCase()}`);
  ws.onopen  = () => console.log('WS connected');
  ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    if (data.data) {
      if (data.data.e === '24hrTicker') handleTickerUpdate(data.data);
      if (data.data.e === 'kline')      handleKlineUpdate(data.data.k);
    }
  };
  ws.onerror = () => showToast('WS error – retrying...', 'error');
  ws.onclose = () => setTimeout(() => connectWS(), 5000);
  APP.wsConn = ws;
}

function handleTickerUpdate(ticker) {
  const price = parseFloat(ticker.c);
  const chgPct = parseFloat(ticker.P);
  APP.lastPrice = price;
  document.getElementById('current-price').textContent = formatPrice(price);
  const el = document.getElementById('price-change');
  el.textContent = (chgPct >= 0 ? '+' : '') + chgPct.toFixed(2) + '%';
  el.className   = 'price-change ' + (chgPct >= 0 ? 'up' : 'down');
  document.getElementById('stat-high').textContent = formatPrice(parseFloat(ticker.h));
  document.getElementById('stat-low').textContent  = formatPrice(parseFloat(ticker.l));
  document.getElementById('stat-vol').textContent  = formatVolume(parseFloat(ticker.q));
  // Update scanner sidebar price
  updateScannerPrice(APP.currentSymbol, price, chgPct);
}

function handleKlineUpdate(k) {
  if (!APP.candleSeries) return;
  const candle = {
    time:  Math.floor(k.t / 1000),
    open:  parseFloat(k.o),
    high:  parseFloat(k.h),
    low:   parseFloat(k.l),
    close: parseFloat(k.c),
    volume:parseFloat(k.v),
  };
  APP.candleSeries.update(candle);
  if (k.x) {
    // Candle closed – update array & recalculate
    const idx = APP.candles.findIndex(c => c.time === candle.time);
    if (idx >= 0) APP.candles[idx] = candle; else APP.candles.push(candle);
    if (APP.candles.length > 350) APP.candles.shift();
    applyIndicators();
    detectPatterns();
    checkSignals();
  }
}

// ---- Fear & Greed (simulated, real API blocked by CORS) ----
function setFearGreed() {
  const val = Math.floor(Math.random() * 60) + 20;
  const el  = document.getElementById('fg-value');
  el.textContent = val;
  el.style.color = val < 30 ? '#ff1744' : val < 50 ? '#f59e0b' : val < 70 ? '#ffd600' : '#00e676';
}
