// State Management
let currentQ = 0;
let answers = [];
let quizData = null;

// Initialize Particles
function initParticles() {
    const container = document.getElementById('bg-particles');
    if (!container) return;

    for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        const size = Math.random() * 3 + 1;
        p.style.width = size + 'px';
        p.style.height = size + 'px';
        p.style.left = Math.random() * 100 + '%';
        p.style.top = Math.random() * 100 + '%';
        p.style.opacity = Math.random() * 0.5;

        // Random drift animation
        const duration = 10 + Math.random() * 20;
        p.style.animation = `float ${duration}s infinite linear`;
        container.appendChild(p);
    }
}

// Screen Switcher
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-' + screenId).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Start Quiz
function startQuiz() {
    document.getElementById('intro-bg').classList.add('hidden');
    showScreen('quiz');
    renderQuestion(0);
}

// Render Question
function renderQuestion(idx) {
    if (!quizData) return;
    currentQ = idx;
    const q = quizData.questions[idx];

    // Update Progress
    const total = quizData.questions.length;
    document.getElementById('q-count').textContent = `第 ${idx + 1} 題 / 共 ${total} 題`;
    const pct = Math.round(((idx) / total) * 100);
    document.getElementById('progress-fill').style.width = pct + '%';
    document.getElementById('q-pct').textContent = pct + '%';

    // Update Text
    document.getElementById('q-text').textContent = q.text;
    document.getElementById('q-hint').textContent = q.hint || '';

    // Update Image
    const qImg = document.getElementById('q-illust');
    qImg.src = q.image || `https://source.unsplash.com/featured/?story,mystery&sig=${idx}`;

    // Render Options
    const wrap = document.getElementById('options-wrap');
    wrap.innerHTML = '';
    const labels = ['A', 'B', 'C', 'D'];

    q.options.forEach((opt, oi) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        if (answers[idx] === oi) btn.classList.add('selected');

        btn.innerHTML = `
            <span class="opt-label">${labels[oi]}</span>
            <span>${opt.label}</span>
        `;
        btn.onclick = () => selectOption(oi);
        wrap.appendChild(btn);
    });

    // Prev Button
    document.getElementById('btn-prev').disabled = idx === 0;
}

// Select Option
function selectOption(oi) {
    answers[currentQ] = oi;

    // Visual feedback
    const btns = document.querySelectorAll('.option-btn');
    btns.forEach((b, i) => b.classList.toggle('selected', i === oi));

    // Auto advance
    setTimeout(() => {
        if (currentQ < quizData.questions.length - 1) {
            renderQuestion(currentQ + 1);
        } else {
            // Update progress to 100%
            document.getElementById('progress-fill').style.width = '100%';
            document.getElementById('q-pct').textContent = '100%';
            setTimeout(showResult, 400);
        }
    }, 400);
}

// Prev Question
function prevQ() {
    if (currentQ > 0) renderQuestion(currentQ - 1);
}

// Calculate Result
function showResult() {
    // Basic scoring logic (sum of scores)
    let totalScore = 0;
    const dimensionScores = {}; // For radar chart if applicable

    answers.forEach((ansIndex, qIndex) => {
        const opt = quizData.questions[qIndex].options[ansIndex];
        totalScore += opt.score || 0;

        // Dimensions
        if (opt.dimensions) {
            for (let d in opt.dimensions) {
                dimensionScores[d] = (dimensionScores[d] || 0) + opt.dimensions[d];
            }
        }
    });

    // Find matching result
    const result = quizData.results.find(r => totalScore >= r.min && totalScore <= r.max) || quizData.results[0];

    // Populate UI
    document.getElementById('res-title').textContent = result.title;
    document.getElementById('res-desc').textContent = result.desc;
    document.getElementById('res-score').textContent = Math.min(100, Math.round((totalScore / (quizData.questions.length * 3)) * 100));
    document.getElementById('res-hero-img').src = result.image || 'https://source.unsplash.com/featured/?achievement';

    // Keywords
    const keywordWrap = document.getElementById('res-keywords');
    keywordWrap.innerHTML = '';
    if (result.keywords) {
        result.keywords.forEach(k => {
            const span = document.createElement('span');
            span.className = 'keyword-tag';
            span.textContent = k;
            keywordWrap.appendChild(span);
        });
    }

    // Detailed Stats Bars
    const statsWrap = document.getElementById('res-stats-bars');
    statsWrap.innerHTML = '';
    if (result.radarData) {
        Object.entries(result.radarData).forEach(([label, value]) => {
            const item = document.createElement('div');
            item.className = 'stat-bar-item';
            item.innerHTML = `
                <div class="stat-bar-label">
                    <span>${label}</span>
                    <span>${value}%</span>
                </div>
                <div class="stat-bar-bg">
                    <div class="stat-bar-fill" style="width: 0%"></div>
                </div>
            `;
            statsWrap.appendChild(item);

            // Trigger animation
            setTimeout(() => {
                item.querySelector('.stat-bar-fill').style.width = value + '%';
            }, 100);
        });
    }

    showScreen('result');

    // Effects
    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#a78bfa', '#3b82f6', '#ffffff']
    });

    // Draw Radar
    if (result.radarData) {
        setTimeout(() => drawRadarChart(result.radarData), 300);
    }
}

// Radar Chart (Simple Canvas implementation)
function drawRadarChart(data) {
    const canvas = document.getElementById('radar-chart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = 300;
    const height = 300;
    canvas.width = width;
    canvas.height = height;

    const centerX = width / 2;
    const centerY = height / 2;
    const radius = 100;
    const keys = Object.keys(data);
    const numAxes = keys.length;

    ctx.clearRect(0, 0, width, height);

    // Draw background circles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    for (let i = 1; i <= 4; i++) {
        ctx.arc(centerX, centerY, radius * (i / 4), 0, Math.PI * 2);
    }
    ctx.stroke();

    // Draw axes
    ctx.beginPath();
    keys.forEach((key, i) => {
        const angle = (i * 2 * Math.PI) / numAxes - Math.PI / 2;
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle));

        // Labels
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px Outfit';
        const labelX = centerX + (radius + 20) * Math.cos(angle);
        const labelY = centerY + (radius + 20) * Math.sin(angle);
        ctx.textAlign = 'center';
        ctx.fillText(key, labelX, labelY);
    });
    ctx.stroke();

    // Draw data polygon
    ctx.fillStyle = 'rgba(167, 139, 250, 0.4)';
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    keys.forEach((key, i) => {
        const angle = (i * 2 * Math.PI) / numAxes - Math.PI / 2;
        const val = data[key] / 100; // Assuming 0-100
        const x = centerX + radius * val * Math.cos(angle);
        const y = centerY + radius * val * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
}

// Save as Image
function saveResultImage() {
    const area = document.getElementById('result-capture-area');
    html2canvas(area, {
        backgroundColor: '#0f172a',
        scale: 2,
        useCORS: true
    }).then(canvas => {
        const link = document.createElement('a');
        link.download = `quiz-result-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    });
}

// Reset Quiz
function resetQuiz() {
    currentQ = 0;
    answers = [];
    document.getElementById('intro-bg').classList.remove('hidden');
    showScreen('intro');
}

// Share (Simple mock for now)
function shareResult() {
    if (navigator.share) {
        navigator.share({
            title: quizData.title,
            text: `我的測驗結果是：${document.getElementById('res-title').textContent}！快來玩玩看！`,
            url: window.location.href
        }).catch(console.error);
    } else {
        alert('連結已複製到剪貼簿（模擬）');
    }
}

// Load Data
window.onload = () => {
    initParticles();

    // Check if quizData is defined (from quiz-data.js)
    if (typeof storyQuizData !== 'undefined') {
        quizData = storyQuizData;
        applyData();
    } else {
        console.error('Quiz data not found!');
    }

    // Mock view count
    document.getElementById('view-count').textContent = Math.floor(Math.random() * 5000 + 1000).toLocaleString();
};

function applyData() {
    document.title = quizData.title;
    document.getElementById('intro-title').textContent = quizData.title;
    document.getElementById('intro-desc').textContent = quizData.description;
    document.getElementById('intro-badge').textContent = `🔮 ${quizData.category || '故事心理測驗'}`;

    if (quizData.introImage) {
        document.getElementById('intro-bg').style.backgroundImage = `url(${quizData.introImage})`;
    }
}
