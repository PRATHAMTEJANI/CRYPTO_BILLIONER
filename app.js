/* ==========================================
   CRYPTOVISION PRO — Main App Entry
   ========================================== */

// ---- Global State ----
window.APP = {
  currentSymbol: 'BTCUSDT',
  currentTf: '1h',
  candles: [],
  indicators: { ma: true, sr: true, fib: true, smc: true, patterns: true },
  srLevels: [],
  signals: [],
  smcData: {},
  wsConn: null,
  priceTimer: null,
  scannerData: [],
  chart: null,
  rsiChart: null,
  macdChart: null,
  candleSeries: null,
  rsiSeries: null,
  macdFastSeries: null,
  macdSlowSeries: null,
  macdHistSeries: null,
  maSeries: {},
  srLines: [],
  fibLines: [],
  smcShapes: [],
  patternMarkers: [],
  lastPrice: 0,
  highPrice: 0,
  lowPrice: 0,
  volume: 0,
  coinList: [
    { symbol:'BTCUSDT', name:'Bitcoin',  icon:'₿',  color:'#F7931A' },
    { symbol:'ETHUSDT', name:'Ethereum', icon:'Ξ',  color:'#627EEA' },
    { symbol:'SOLUSDT', name:'Solana',   icon:'◎',  color:'#9945FF' },
    { symbol:'XRPUSDT', name:'Ripple',   icon:'✕',  color:'#00AAE4' },
    { symbol:'DOGEUSDT',name:'Dogecoin', icon:'Ð',  color:'#C2A633' },
    { symbol:'ADAUSDT', name:'Cardano',  icon:'₳',  color:'#0033AD' },
    { symbol:'BNBUSDT', name:'BNB',      icon:'Ƀ',  color:'#F3BA2F' },
    { symbol:'MATICUSDT',name:'Polygon', icon:'⬡',  color:'#8247E5' },
    { symbol:'AVAXUSDT',name:'Avalanche',icon:'Ⓐ',  color:'#E84142' },
    { symbol:'DOTUSDT', name:'Polkadot', icon:'●',  color:'#E6007A' },
    { symbol:'LTCUSDT', name:'Litecoin', icon:'Ł',  color:'#BFBBBB' },
    { symbol:'LINKUSDT',name:'Chainlink',icon:'⬡',  color:'#2A5ADA' },
    { symbol:'UNIUSDT', name:'Uniswap',  icon:'🦄', color:'#FF007A' },
    { symbol:'ATOMUSDT',name:'Cosmos',   icon:'⚛',  color:'#2E3148' },
    { symbol:'NEARUSDT',name:'NEAR',     icon:'Ⓝ',  color:'#00C08B' },
  ],
};

// ---- Utility Functions ----
function formatPrice(p) {
  if (!p || isNaN(p)) return '$0.00';
  if (p >= 1000) return '$' + p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1)    return '$' + p.toFixed(4);
  return '$' + p.toFixed(6);
}
function formatVolume(v) {
  if (v >= 1e9) return (v/1e9).toFixed(2)+'B';
  if (v >= 1e6) return (v/1e6).toFixed(2)+'M';
  if (v >= 1e3) return (v/1e3).toFixed(2)+'K';
  return v.toFixed(2);
}
function showToast(msg, type='info') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3100);
}
function coinBySymbol(sym) {
  return APP.coinList.find(c => c.symbol === sym) || { symbol: sym, name: sym, icon: '●', color: '#00d4ff' };
}

// ---- Live Clock ----
function startClock() {
  const el = document.getElementById('live-clock');
  setInterval(() => {
    const now = new Date();
    el.textContent = now.toUTCString().slice(17, 25) + ' UTC';
  }, 1000);
}

// ---- Tab Switch Helper ----
function switchTab(tab) {
  // Sync desktop tabs
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  // Sync mobile nav
  document.querySelectorAll('.mobile-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));

  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  if (tab === 'scanner') {
    document.getElementById('tab-content-scanner').classList.remove('hidden');
    document.getElementById('main-layout').style.display = 'none';
    buildScannerTable();
    buildMobileScannerCards();
  } else if (tab === 'ai') {
    document.getElementById('tab-content-ai').classList.remove('hidden');
    document.getElementById('main-layout').style.display = 'none';
    runAIAnalysis();
  } else {
    document.getElementById('main-layout').style.display = '';
    // Resize chart after layout change
    setTimeout(() => { if (APP.chart) APP.chart.timeScale().fitContent(); }, 100);
  }
}

// ---- DOM Bindings ----
function bindUI() {
  // Desktop tab switching
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Mobile bottom nav
  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Timeframe buttons
  document.querySelectorAll('.tf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      APP.currentTf = btn.dataset.tf;
      loadCandles();
    });
  });

  // Indicator toggles
  document.querySelectorAll('.ind-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      const ind = btn.dataset.ind;
      APP.indicators[ind] = btn.classList.contains('active');
      applyIndicators();
    });
  });

  // Coin dropdown
  const selDisplay = document.getElementById('selected-coin-display');
  const dropdown   = document.getElementById('coin-dropdown');
  selDisplay.addEventListener('click', () => dropdown.classList.toggle('open'));
  document.addEventListener('click', e => {
    if (!selDisplay.contains(e.target) && !dropdown.contains(e.target))
      dropdown.classList.remove('open');
  });

  // Scanner refresh
  document.getElementById('refresh-scanner').addEventListener('click', fetchScannerData);

  // Scanner sort
  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderScannerSidebar(btn.dataset.sort);
    });
  });

  // Scanner search
  document.getElementById('scanner-search').addEventListener('input', e => {
    filterScanner(e.target.value);
  });

  // AI refresh
  document.getElementById('ai-refresh-btn').addEventListener('click', runAIAnalysis);
}

// ---- Coin Dropdown Populate ----
function populateCoinDropdown() {
  const dd = document.getElementById('coin-dropdown');
  dd.innerHTML = '';
  APP.coinList.forEach(coin => {
    const item = document.createElement('div');
    item.className = 'dropdown-item' + (coin.symbol === APP.currentSymbol ? ' active' : '');
    item.innerHTML = `<span class="d-icon">${coin.icon}</span>
      <div><div class="d-symbol">${coin.symbol.replace('USDT','')}</div>
      <div class="d-name">${coin.name}</div></div>`;
    item.addEventListener('click', () => {
      APP.currentSymbol = coin.symbol;
      document.getElementById('coin-icon-display').textContent = coin.icon;
      document.getElementById('coin-symbol-display').textContent = coin.symbol;
      document.getElementById('coin-name-display').textContent  = coin.name;
      document.querySelectorAll('.dropdown-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      document.getElementById('coin-dropdown').classList.remove('open');
      document.querySelectorAll('.scanner-item').forEach(i => {
        i.classList.toggle('active-coin', i.dataset.symbol === coin.symbol);
      });
      loadCandles();
      connectWS();
    });
    dd.appendChild(item);
  });
}

// ---- Init App ----
document.addEventListener('DOMContentLoaded', () => {
  startClock();
  bindUI();
  populateCoinDropdown();
  initCharts();
  fetchScannerData();
  loadCandles();
  connectWS();
  setFearGreed();
});
