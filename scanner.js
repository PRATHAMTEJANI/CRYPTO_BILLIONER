/* ==========================================
   CRYPTOVISION PRO — Market Scanner
   + AI Analysis Panel + Mobile Cards
   ========================================== */

// ---- Scanner Data from CoinGecko ----
async function fetchScannerData() {
  try {
    const url = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&price_change_percentage=1h,24h,7d';
    const res  = await fetch(url);
    const data = await res.json();
    APP.scannerData = data;
    renderScannerSidebar('mcap');
    if (document.getElementById('tab-content-scanner') && !document.getElementById('tab-content-scanner').classList.contains('hidden')) {
      buildScannerTable();
    }
  } catch(e) {
    // fallback – show placeholder data
    APP.scannerData = generateFallbackScannerData();
    renderScannerSidebar('mcap');
    console.warn('CoinGecko rate limited – using fallback data');
  }
}

function generateFallbackScannerData() {
  const coins = [
    { id:'bitcoin',  symbol:'btc', name:'Bitcoin',   current_price:67300, price_change_percentage_24h:1.2,  market_cap_rank:1,  market_cap:1.3e12, total_volume:28e9 },
    { id:'ethereum', symbol:'eth', name:'Ethereum',  current_price:3245,  price_change_percentage_24h:-0.8, market_cap_rank:2,  market_cap:3.9e11, total_volume:12e9 },
    { id:'solana',   symbol:'sol', name:'Solana',    current_price:178,   price_change_percentage_24h:3.4,  market_cap_rank:5,  market_cap:7.8e10, total_volume:3.2e9},
    { id:'xrp',      symbol:'xrp', name:'XRP',       current_price:0.62,  price_change_percentage_24h:-1.1, market_cap_rank:6,  market_cap:6.5e10, total_volume:2.1e9},
    { id:'dogecoin', symbol:'doge',name:'Dogecoin',  current_price:0.165, price_change_percentage_24h:2.1,  market_cap_rank:9,  market_cap:2.4e10, total_volume:1.4e9},
    { id:'cardano',  symbol:'ada', name:'Cardano',   current_price:0.55,  price_change_percentage_24h:-0.3, market_cap_rank:10, market_cap:1.9e10, total_volume:0.7e9},
    { id:'binancecoin',symbol:'bnb',name:'BNB',      current_price:598,   price_change_percentage_24h:0.9,  market_cap_rank:4,  market_cap:9.1e10, total_volume:2.0e9},
    { id:'polkadot', symbol:'dot', name:'Polkadot',  current_price:9.2,   price_change_percentage_24h:-2.1, market_cap_rank:14, market_cap:1.2e10, total_volume:0.5e9},
    { id:'avalanche',symbol:'avax',name:'Avalanche', current_price:38.5,  price_change_percentage_24h:1.7,  market_cap_rank:12, market_cap:1.6e10, total_volume:0.8e9},
    { id:'chainlink',symbol:'link',name:'Chainlink', current_price:18.3,  price_change_percentage_24h:0.4,  market_cap_rank:15, market_cap:1.0e10, total_volume:0.6e9},
    { id:'matic',    symbol:'matic',name:'Polygon',  current_price:0.93,  price_change_percentage_24h:-1.5, market_cap_rank:16, market_cap:0.9e10, total_volume:0.4e9},
    { id:'uniswap',  symbol:'uni', name:'Uniswap',   current_price:10.2,  price_change_percentage_24h:2.8,  market_cap_rank:18, market_cap:0.8e10, total_volume:0.3e9},
    { id:'litecoin', symbol:'ltc', name:'Litecoin',  current_price:97,    price_change_percentage_24h:0.2,  market_cap_rank:20, market_cap:0.7e10, total_volume:0.5e9},
    { id:'cosmos',   symbol:'atom',name:'Cosmos',    current_price:11.5,  price_change_percentage_24h:-0.7, market_cap_rank:22, market_cap:0.6e10, total_volume:0.2e9},
    { id:'near',     symbol:'near',name:'NEAR',      current_price:7.8,   price_change_percentage_24h:4.1,  market_cap_rank:25, market_cap:0.5e10, total_volume:0.4e9},
  ];
  return coins;
}

function renderScannerSidebar(sortBy = 'mcap') {
  let data = [...(APP.scannerData || [])];
  if (sortBy === 'change') data.sort((a,b) => (b.price_change_percentage_24h||0) - (a.price_change_percentage_24h||0));
  else if (sortBy === 'price') data.sort((a,b) => b.current_price - a.current_price);
  else data.sort((a,b) => (a.market_cap_rank||99) - (b.market_cap_rank||99));

  const list = document.getElementById('scanner-list');
  const icons = { btc:'₿',eth:'Ξ',sol:'◎',xrp:'✕',doge:'Ð',ada:'₳',bnb:'Ƀ',matic:'⬡',avax:'Ⓐ',dot:'●',link:'⬡',uni:'🦄',ltc:'Ł',atom:'⚛',near:'Ⓝ' };
  const colors = { btc:'#F7931A',eth:'#627EEA',sol:'#9945FF',xrp:'#00AAE4',doge:'#C2A633',ada:'#0033AD',bnb:'#F3BA2F',matic:'#8247E5',avax:'#E84142',dot:'#E6007A' };

  list.innerHTML = data.slice(0,15).map((coin, i) => {
    const sym   = coin.symbol.toLowerCase();
    const icon  = icons[sym]  || coin.symbol.toUpperCase()[0];
    const color = colors[sym] || '#00d4ff';
    const chg   = coin.price_change_percentage_24h || 0;
    const binanceSym = coin.symbol.toUpperCase() + 'USDT';
    const isActive = binanceSym === APP.currentSymbol;
    return `<div class="scanner-item${isActive ? ' active-coin' : ''}" data-symbol="${binanceSym}" onclick="selectCoinFromScanner('${binanceSym}','${coin.name}','${icon}')">
      <span class="scanner-rank">${coin.market_cap_rank || i+1}</span>
      <div class="scanner-coin-icon" style="background:${color}22;color:${color};">${icon}</div>
      <div class="scanner-coin-info">
        <div class="scanner-coin-symbol">${coin.symbol.toUpperCase()}</div>
        <div class="scanner-coin-name">${coin.name}</div>
      </div>
      <div class="scanner-coin-right">
        <div class="scanner-coin-price">${formatPrice(coin.current_price)}</div>
        <div class="scanner-coin-change ${chg>=0?'change-up':'change-down'}">${chg>=0?'+':''}${chg.toFixed(2)}%</div>
      </div>
    </div>`;
  }).join('');
}

function filterScanner(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.scanner-item').forEach(item => {
    const sym  = item.querySelector('.scanner-coin-symbol')?.textContent.toLowerCase() || '';
    const name = item.querySelector('.scanner-coin-name')?.textContent.toLowerCase()  || '';
    item.style.display = (sym.includes(q) || name.includes(q)) ? '' : 'none';
  });
}

function updateScannerPrice(symbol, price, chgPct) {
  const sym = symbol.replace('USDT','');
  document.querySelectorAll('.scanner-item').forEach(item => {
    if (item.dataset.symbol === symbol) {
      const priceEl = item.querySelector('.scanner-coin-price');
      const chgEl   = item.querySelector('.scanner-coin-change');
      if (priceEl) priceEl.textContent = formatPrice(price);
      if (chgEl)   { chgEl.textContent = (chgPct>=0?'+':'') + parseFloat(chgPct).toFixed(2)+'%'; chgEl.className = 'scanner-coin-change '+(chgPct>=0?'change-up':'change-down'); }
    }
  });
}

function selectCoinFromScanner(symbol, name, icon) {
  APP.currentSymbol = symbol;
  document.getElementById('coin-icon-display').textContent   = icon;
  document.getElementById('coin-symbol-display').textContent = symbol;
  document.getElementById('coin-name-display').textContent   = name;
  document.querySelectorAll('.scanner-item').forEach(i => i.classList.toggle('active-coin', i.dataset.symbol === symbol));
  document.querySelectorAll('.dropdown-item').forEach(i => i.classList.toggle('active', false));
  loadCandles();
  connectWS();
}

// ---- Mobile Scanner Cards ----
function buildMobileScannerCards() {
  const el = document.getElementById('mobile-scanner-cards');
  if (!el) return;
  const icons  = { btc:'₿',eth:'Ξ',sol:'◎',xrp:'✕',doge:'Ð',ada:'₳',bnb:'Ƀ',matic:'⬡',avax:'Ⓐ',dot:'●',link:'⬡',uni:'🦄',ltc:'Ł',atom:'⚛',near:'Ⓝ' };
  const colors = { btc:'#F7931A',eth:'#627EEA',sol:'#9945FF',xrp:'#00AAE4',doge:'#C2A633',ada:'#0033AD',bnb:'#F3BA2F',matic:'#8247E5',avax:'#E84142',dot:'#E6007A' };
  const data = APP.scannerData || [];
  el.innerHTML = data.slice(0,20).map(coin => {
    const sym   = coin.symbol.toLowerCase();
    const icon  = icons[sym]  || coin.symbol.toUpperCase()[0];
    const color = colors[sym] || '#00d4ff';
    const chg24 = coin.price_change_percentage_24h || 0;
    const chg1h = coin.price_change_percentage_1h_in_currency || (Math.random()*2-1);
    const binSym = coin.symbol.toUpperCase() + 'USDT';
    return `<div class="mobile-scanner-card" onclick="selectCoinFromScanner('${binSym}','${coin.name}','${icon}')">
      <div class="msc-icon" style="background:${color}18;color:${color};border:1.5px solid ${color}30">${icon}</div>
      <div class="msc-info">
        <div class="msc-name">${coin.name}</div>
        <div class="msc-symbol">${coin.symbol.toUpperCase()} &nbsp;·&nbsp; Rank #${coin.market_cap_rank||'--'}</div>
      </div>
      <div class="msc-right">
        <div class="msc-price">${formatPrice(coin.current_price)}</div>
        <div class="msc-change ${chg24>=0?'up':'down'}">${chg24>=0?'+':''}${parseFloat(chg24).toFixed(2)}%</div>
        <div class="msc-mcap">MCap: $${formatVolume(coin.market_cap||0)}</div>
      </div>
    </div>`;
  }).join('');
}

// ---- Full Scanner Table ----
function buildScannerTable() {
  const tbody = document.getElementById('scanner-table-body');
  const icons = { btc:'₿',eth:'Ξ',sol:'◎',xrp:'✕',doge:'Ð',ada:'₳',bnb:'Ƀ',matic:'⬡',avax:'Ⓐ',dot:'●',link:'⬡',uni:'🦄',ltc:'Ł',atom:'⚛',near:'Ⓝ' };
  const colors = { btc:'#F7931A',eth:'#627EEA',sol:'#9945FF',xrp:'#00AAE4',doge:'#C2A633',ada:'#0033AD',bnb:'#F3BA2F',matic:'#8247E5',avax:'#E84142',dot:'#E6007A' };

  if (!APP.scannerData.length) { tbody.innerHTML = '<tr><td colspan="9" class="scanner-loading">Loading…</td></tr>'; return; }

  tbody.innerHTML = APP.scannerData.map((coin, i) => {
    const sym   = coin.symbol.toLowerCase();
    const icon  = icons[sym]  || coin.symbol.toUpperCase()[0];
    const color = colors[sym] || '#00d4ff';
    const h1    = coin.price_change_percentage_1h_in_currency || (Math.random()*2-1).toFixed(2);
    const h24   = coin.price_change_percentage_24h || 0;
    const d7    = coin.price_change_percentage_7d_in_currency || (Math.random()*10-5).toFixed(2);
    const signal = h24 > 2 ? 'buy' : h24 < -2 ? 'sell' : 'neutral';
    const signalLabel = h24 > 2 ? 'BUY' : h24 < -2 ? 'SELL' : 'HOLD';
    return `<tr onclick="selectCoinFromScanner('${coin.symbol.toUpperCase()}USDT','${coin.name}','${icon}')">
      <td>${coin.market_cap_rank || i+1}</td>
      <td><div class="coin-cell">
        <div class="coin-cell-icon" style="background:${color}22;color:${color};">${icon}</div>
        <div><div style="font-weight:600">${coin.name}</div><div style="color:#7a91b0;font-size:10px">${coin.symbol.toUpperCase()}</div></div>
      </div></td>
      <td class="mono">${formatPrice(coin.current_price)}</td>
      <td class="mono ${h1>=0?'change-up':'change-down'}">${h1>=0?'+':''}${parseFloat(h1).toFixed(2)}%</td>
      <td class="mono ${h24>=0?'change-up':'change-down'}">${h24>=0?'+':''}${parseFloat(h24).toFixed(2)}%</td>
      <td class="mono ${d7>=0?'change-up':'change-down'}">${d7>=0?'+':''}${parseFloat(d7).toFixed(2)}%</td>
      <td class="mono">$${formatVolume(coin.market_cap||0)}</td>
      <td class="mono">$${formatVolume(coin.total_volume||0)}</td>
      <td><span class="signal-badge ${signal}">${signalLabel}</span></td>
    </tr>`;
  }).join('');
}

// ---- AI Analysis ----
function runAIAnalysis() {
  if (!APP.candles || APP.candles.length < 20) {
    showToast('Load chart data first', 'error');
    return;
  }
  const candles  = APP.candles;
  const last     = candles[candles.length-1];
  const price    = last.close;
  const closes   = candles.map(c=>c.close);

  // Trend
  const ma20  = closes.slice(-20).reduce((s,v)=>s+v,0)/20;
  const ma50  = closes.slice(-50).reduce((s,v)=>s+v,0)/(Math.min(50,closes.length));
  const ma200 = closes.slice(-200).reduce((s,v)=>s+v,0)/(Math.min(200,closes.length));
  const trendLabel = price > ma20 && ma20 > ma50 ? '🐂 Strong Uptrend' : price < ma20 && ma20 < ma50 ? '🐻 Strong Downtrend' : price > ma20 ? '📈 Short-term Bullish' : '📉 Short-term Bearish';
  const trendDetail = `Price vs MA20: ${price>ma20?'above ▲':'below ▼'} | MA20 vs MA50: ${ma20>ma50?'bullish crossover ✓':'bearish crossover ✗'}`;

  // Support/Resistance
  const supports    = APP.srLevels.filter(l=>l.type.includes('support'));
  const resistances = APP.srLevels.filter(l=>l.type.includes('resistance'));
  const nearSup = supports.length  ? supports.sort((a,b)=>b.price-a.price)[0] : null;
  const nearRes = resistances.length ? resistances.sort((a,b)=>a.price-b.price)[0] : null;

  // RSI
  const rsiData = calcRSI(closes, candles.map(c=>c.time), 14);
  const rsiVal  = rsiData.length ? rsiData[rsiData.length-1].value : 50;
  const rsiLabel = rsiVal > 70 ? 'Overbought 🔴' : rsiVal < 30 ? 'Oversold 🟢' : 'Neutral ⚪';
  const rsiDetail= `RSI(14): ${rsiVal.toFixed(1)} — ${rsiVal>70?'Consider taking profits or looking for reversal signals.':rsiVal<30?'Watch for bullish reversal. Potential bounce incoming.':'RSI in neutral zone, no extreme reading.'}`;

  // MACD
  const { macdLine, signalLine } = calcMACD(closes, candles.map(c=>c.time));
  const lastMACD = macdLine.length ? macdLine[macdLine.length-1].value : 0;
  const lastSig  = signalLine.length ? signalLine[signalLine.length-1].value : 0;
  const macdLabel  = lastMACD > lastSig ? 'Bullish Crossover 🟢' : 'Bearish Crossover 🔴';
  const macdDetail = `MACD: ${lastMACD.toFixed(4)} | Signal: ${lastSig.toFixed(4)} — ${lastMACD>lastSig?'MACD above signal line, bullish momentum.':'MACD below signal line, bearish pressure.'}`;

  // Breakout
  const breakoutHigh = nearRes ? nearRes.price : price * 1.03;
  const breakoutLow  = nearSup  ? nearSup.price  : price * 0.97;
  const breakoutLabel  = `${formatPrice(breakoutLow)} – ${formatPrice(breakoutHigh)}`;
  const breakoutDetail = `${nearRes && ((nearRes.price-price)/price*100).toFixed(2)}% to resistance | ${nearSup && ((price-nearSup.price)/price*100).toFixed(2)}% to support`;

  // Update DOM
  document.getElementById('ai-trend').textContent        = trendLabel;
  document.getElementById('ai-trend-detail').textContent = trendDetail;
  document.getElementById('ai-support').textContent      = nearSup ? formatPrice(nearSup.price) : 'Calculating…';
  document.getElementById('ai-support-detail').textContent = nearSup ? `Touched ${nearSup.touches}× · ${((price-nearSup.price)/price*100).toFixed(2)}% below price` : '--';
  document.getElementById('ai-resistance').textContent   = nearRes ? formatPrice(nearRes.price) : 'Calculating…';
  document.getElementById('ai-resistance-detail').textContent = nearRes ? `Touched ${nearRes.touches}× · ${((nearRes.price-price)/price*100).toFixed(2)}% above price` : '--';
  document.getElementById('ai-breakout').textContent     = breakoutLabel;
  document.getElementById('ai-breakout-detail').textContent = '📐 ' + breakoutDetail;
  document.getElementById('ai-rsi-insight').textContent  = rsiLabel;
  document.getElementById('ai-rsi-detail').textContent   = rsiDetail;
  document.getElementById('ai-macd-insight').textContent = macdLabel;
  document.getElementById('ai-macd-detail').textContent  = macdDetail;

  // Full analysis typewriter
  const coin = coinBySymbol(APP.currentSymbol);
  const fullText = `🔍 AI ANALYSIS — ${coin.name} (${APP.currentSymbol}) [${APP.currentTf}]

TREND: ${trendLabel}
${trendDetail}

SUPPORT: ${nearSup ? formatPrice(nearSup.price) + ` (${nearSup.touches} touches)` : 'No clear support'}
RESISTANCE: ${nearRes ? formatPrice(nearRes.price) + ` (${nearRes.touches} touches)` : 'No clear resistance'}

RSI: ${rsiVal.toFixed(1)} — ${rsiLabel}
${rsiDetail}

MACD: ${macdLabel}
${macdDetail}

ORDER BLOCKS: ${APP.smcData.orderBlocks?.length || 0} detected
FVG ZONES: ${APP.smcData.fvgZones?.length || 0} gaps found
BOS/CHOCH: ${APP.smcData.bosChoch?.length || 0} structure breaks identified

⚠️ DISCLAIMER: This analysis is for educational purposes only. Always do your own research. Never invest more than you can afford to lose.`;

  typewriterEffect('ai-typewriter', fullText, 15);
  showToast('AI analysis refreshed', 'success');
}

function typewriterEffect(elId, text, speed=18) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = '';
  let i = 0;
  const timer = setInterval(() => {
    el.textContent += text[i];
    el.scrollTop = el.scrollHeight;
    i++;
    if (i >= text.length) clearInterval(timer);
  }, speed);
}
