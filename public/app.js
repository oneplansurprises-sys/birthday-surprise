const API_URL = "https://birthday-surprise-o06n.onrender.com/";
const screens = {
  landing: document.getElementById('screen-landing'),
  auth: document.getElementById('screen-auth'),
  details: document.getElementById('screen-details'),
  thanks: document.getElementById('screen-thanks')
};

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

let currentGuestId = null;

// ---- Landing -> Auth ----
document.getElementById('btn-reveal').addEventListener('click', () => {
  showScreen('auth');
});

// ---- Auth (signup acts as login too, for a returning guest) ----
const authForm = document.getElementById('authForm');
const authMsg = document.getElementById('authMsg');
const authBtn = document.getElementById('authBtn');

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authMsg.className = 'msg';
  authMsg.textContent = '';
  authBtn.disabled = true;
  authBtn.textContent = 'Please wait...';

  const email = authForm.email.value.trim();
  const password = authForm.password.value;

  try {
    const res = await fetch(`${API_URL}/api/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');

    currentGuestId = data.id;
    if (data.hasDetails) {
      // already filled the questionnaire before
      showScreen('thanks');
    } else {
      showScreen('details');
    }
  } catch (err) {
    authMsg.className = 'msg err';
    authMsg.textContent = err.message;
  } finally {
    authBtn.disabled = false;
    authBtn.textContent = 'Continue to your surprise →';
  }
});

// ---- Details (questionnaire) ----
const detailsForm = document.getElementById('detailsForm');
const detailsMsg = document.getElementById('detailsMsg');
const detailsBtn = document.getElementById('detailsBtn');

detailsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  detailsMsg.className = 'msg';
  detailsMsg.textContent = '';

  if (!currentGuestId) {
    detailsMsg.className = 'msg err';
    detailsMsg.textContent = 'Please sign in again.';
    showScreen('auth');
    return;
  }

  detailsBtn.disabled = true;
  detailsBtn.textContent = 'Sending...';

  const payload = {
    fullName: detailsForm.fullName.value.trim(),
    dob: detailsForm.dob.value,
    address: detailsForm.address.value.trim(),
    wishes: detailsForm.wishes.value.trim()
  };

  try {
    const res = await fetch(`${API_URL}/api/details/${currentGuestId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    showScreen('thanks');
    launchConfetti();
  } catch (err) {
    detailsMsg.className = 'msg err';
    detailsMsg.textContent = err.message;
  } finally {
    detailsBtn.disabled = false;
    detailsBtn.textContent = 'Send & Unlock Surprise 🎉';
  }
});

// ---- Tiny confetti burst (no external libraries) ----
function launchConfetti() {
  const colors = ['#ff6fa5', '#ffd166', '#8b5cf6', '#7dd3fc', '#e0507f'];
  for (let i = 0; i < 60; i++) {
    const el = document.createElement('div');
    el.style.position = 'fixed';
    el.style.top = '-10px';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.width = '8px';
    el.style.height = '14px';
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.opacity = '0.9';
    el.style.transform = `rotate(${Math.random() * 360}deg)`;
    el.style.zIndex = '999';
    el.style.borderRadius = '2px';
    el.style.pointerEvents = 'none';
    document.body.appendChild(el);

    const duration = 2500 + Math.random() * 1800;
    const drift = (Math.random() - 0.5) * 200;
    el.animate(
      [
        { transform: el.style.transform, top: '-10px', offset: 0 },
        { transform: `translateX(${drift}px) rotate(${Math.random() * 720}deg)`, top: '100vh', offset: 1 }
      ],
      { duration, easing: 'ease-in' }
    ).onfinish = () => el.remove();
  }
}
