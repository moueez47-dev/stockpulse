let isSignup = false;

const formTitle = document.getElementById('formTitle');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const submitBtn = document.getElementById('submitBtn');
const message = document.getElementById('message');
const switchText = document.getElementById('switchText');

function setMode(signup) {
    isSignup = signup;
    formTitle.textContent = signup ? 'Signup' : 'Login';
    submitBtn.textContent = signup ? 'Signup' : 'Login';
    nameInput.style.display = signup ? 'block' : 'none';
    switchText.innerHTML = signup
        ? 'Already have an account? <a href="#" id="switchLink">Login karo</a>'
        : 'Don\'t have an account? <a href="#" id="switchLink">Signup karo</a>';
    message.textContent = '';
    document.getElementById('switchLink').addEventListener('click', (e) => {
        e.preventDefault();
        setMode(!isSignup);
    });
}

async function submitForm() {
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const name = nameInput.value.trim();

    message.style.color = '#94a3b8';
    message.textContent = 'Please wait...';

    try {
        const url = isSignup ? '/api/signup' : '/api/login';
        const body = isSignup ? { name, email, password } : { email, password };

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Something went wrong.');
        }

        if (isSignup) {
            message.style.color = '#22c55e';
            message.textContent = 'Account created! Please login now.';
            setMode(false);
        } else {
            localStorage.setItem('token', data.token);
            localStorage.setItem('userName', data.name);
            localStorage.setItem('plan', data.plan);
            window.location.href = 'index.html';
        }
    } catch (err) {
        message.style.color = '#ef4444';
        message.textContent = err.message;
    }
}

submitBtn.addEventListener('click', submitForm);
setMode(false);