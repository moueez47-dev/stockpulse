const token = localStorage.getItem('token');
if (!token) {
    window.location.href = 'login.html';
}

const planMessage = document.getElementById('planMessage');
const freeBtn = document.getElementById('freeBtn');
const proBtn = document.getElementById('proBtn');

function showPlan() {
    const plan = localStorage.getItem('plan') || 'free';
    document.getElementById('userPlan').textContent = plan.toUpperCase();

    freeBtn.disabled = plan === 'free';
    freeBtn.textContent = plan === 'free' ? 'Current plan' : 'Switch to Free';

    proBtn.disabled = plan === 'pro';
    proBtn.textContent = plan === 'pro' ? 'Current plan' : 'Upgrade to Pro';
}

async function changePlan(plan) {
    planMessage.style.color = '#94a3b8';
    planMessage.textContent = 'Updating plan...';

    try {
        const res = await fetch('/api/plan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ plan })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        localStorage.setItem('plan', data.plan);
        showPlan();
        planMessage.style.color = '#22c55e';
        planMessage.textContent = 'Your plan is now ' + data.plan.toUpperCase() + '.';
    } catch (err) {
        planMessage.style.color = '#ef4444';
        planMessage.textContent = err.message;
    }
}

freeBtn.addEventListener('click', () => changePlan('free'));
proBtn.addEventListener('click', () => changePlan('pro'));

showPlan();