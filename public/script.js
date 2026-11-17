const token = localStorage.getItem('token');
if (!token) {
    window.location.href = 'login.html';
}

document.getElementById('userName').textContent = localStorage.getItem('userName') || '';
document.getElementById('userPlan').textContent =
    (localStorage.getItem('plan') || 'free').toUpperCase();

document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.clear();
    window.location.href = 'login.html';
});
const symbolInput = document.getElementById('symbolInput');
const searchBtn = document.getElementById('searchBtn');
const status = document.getElementById('status');

async function searchStock() {
    const symbol = symbolInput.value.trim().toUpperCase();

    if (!symbol) {
        status.textContent = 'Please enter a stock symbol.';
        return;
    }

    status.textContent = 'Fetching stock data...';
    searchBtn.disabled = true;

    try {
        const response = await fetch(`/api/quote/${encodeURIComponent(symbol)}`);
        const data = await response.json();

        if (!response.ok || data.error) {
            throw new Error(data.error || 'Unable to fetch stock data.');
        }

        if (!data.t || data.c === 0) {
            throw new Error('No valid quote found for this symbol.');
        }

        document.getElementById('stockSymbol').textContent = symbol;
        document.getElementById('currentPrice').textContent = '$' + data.c.toFixed(2);

        const change = data.d;
        const percentage = data.dp;

        const changeElement = document.getElementById('priceChange');

        changeElement.textContent =
            `${change >= 0 ? '+' : ''}${change.toFixed(2)} (${percentage.toFixed(2)}%) today`;

        changeElement.style.color = change >= 0 ? '#22c55e' : '#ef4444';

        document.getElementById('dayHigh').textContent = '$' + data.h.toFixed(2);
        document.getElementById('dayLow').textContent = '$' + data.l.toFixed(2);
        document.getElementById('openPrice').textContent = '$' + data.o.toFixed(2);
        document.getElementById('previousClose').textContent = '$' + data.pc.toFixed(2);

        status.textContent = 'Stock data loaded successfully.';

    } catch (error) {
        status.textContent = error.message;
    } finally {
        searchBtn.disabled = false;
    }
}

searchBtn.addEventListener('click', searchStock);

symbolInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        searchStock();
    }
});

searchStock();
const watchBtn = document.getElementById('watchBtn');
const watchlistEl = document.getElementById('watchlist');
const watchMessage = document.getElementById('watchMessage');
const watchCount = document.getElementById('watchCount');

const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
};

function showWatchMessage(text, isError) {
    watchMessage.style.color = isError ? '#ef4444' : '#22c55e';
    watchMessage.textContent = text;
}

async function loadWatchlist() {
    try {
        const res = await fetch('/api/watchlist', { headers: authHeaders });
        const data = await res.json();

        if (res.status === 401) {
            localStorage.clear();
            window.location.href = 'login.html';
            return;
        }
        if (!res.ok) throw new Error(data.error);
        localStorage.setItem('plan', data.plan);
document.getElementById('userPlan').textContent = data.plan.toUpperCase();

        watchCount.textContent = data.limit
            ? `${data.watchlist.length} / ${data.limit} stocks (${data.plan.toUpperCase()} plan)`
            : `${data.watchlist.length} stocks (${data.plan.toUpperCase()} plan)`;

        watchlistEl.innerHTML = '';

        if (data.watchlist.length === 0) {
            watchlistEl.innerHTML =
                '<p class="muted">No stocks yet. Search a stock and click "+ Watchlist".</p>';
            return;
        }

        for (const symbol of data.watchlist) {
            addWatchRow(symbol);
        }
    } catch (err) {
        showWatchMessage(err.message, true);
    }
}

async function addWatchRow(symbol) {
    const row = document.createElement('div');
    row.className = 'watch-row';
    row.innerHTML = `
        <span class="watch-symbol">${symbol}</span>
        <span class="watch-price">...</span>
        <button class="watch-remove">Remove</button>
    `;
    watchlistEl.appendChild(row);

    row.querySelector('.watch-symbol').addEventListener('click', () => {
        symbolInput.value = symbol;
        searchStock();
    });

    row.querySelector('.watch-remove').addEventListener('click', async () => {
        await fetch('/api/watchlist/' + symbol, {
            method: 'DELETE',
            headers: authHeaders
        });
        showWatchMessage(symbol + ' removed.', false);
        loadWatchlist();
    });

    try {
        const res = await fetch('/api/quote/' + symbol);
        const q = await res.json();
        const priceEl = row.querySelector('.watch-price');
        priceEl.textContent = '$' + q.c.toFixed(2);
        priceEl.style.color = q.d >= 0 ? '#22c55e' : '#ef4444';
    } catch (err) {
        row.querySelector('.watch-price').textContent = '--';
    }
}

watchBtn.addEventListener('click', async () => {
    const symbol = document.getElementById('stockSymbol').textContent;
    try {
        const res = await fetch('/api/watchlist', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ symbol })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showWatchMessage(symbol + ' added to your watchlist.', false);
        loadWatchlist();
    } catch (err) {
        showWatchMessage(err.message, true);
    }
});

loadWatchlist();
