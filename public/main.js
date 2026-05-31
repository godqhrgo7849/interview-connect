let token = localStorage.getItem('token');
let currentQuestionIds = [];
let currentQuestionTitles = [];
let chatHistory = [];
let currentUser;
let isAIInterview = false;
let currentInterviewId;

// Socket & WebRTC Variables
let socket;
let localStream;
let peerConnection;
let currentRoomId;

const rtcConfig = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
};

// 탭 전환
function showTab(type) {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    
    // 제거 (기존 인라인 스타일 제거)
    loginForm.style.display = '';
    signupForm.style.display = '';

    if (type === 'login') {
        loginForm.classList.add('active');
        signupForm.classList.remove('active');
    } else {
        loginForm.classList.remove('active');
        signupForm.classList.add('active');
    }
    
    document.getElementById('login-tab-btn').className = type === 'login' ? 'active' : '';
    document.getElementById('signup-tab-btn').className = type === 'signup' ? 'active' : '';
}

// 회원가입
document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const desiredJob = document.getElementById('signup-job').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;

    if (password !== confirmPassword) {
        showMessage('비밀번호가 일치하지 않습니다.', true);
        return;
    }

    try {
        const res = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, desiredJob })
        });
        const data = await res.json();
        if (data.success) {
            showMessage('회원가입 성공! 로그인해 주세요.');
            e.target.reset(); 
            showTab('login');
        } else {
            showMessage(data.message, true);
        }
    } catch (err) {
        showMessage('서버 오류 발생', true);
    }
});

// 로그인
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.success) {
            token = data.token;
            localStorage.setItem('token', token);
            initMain(data.user);
        } else {
            showMessage(data.message, true);
        }
    } catch (err) {
        showMessage('서버 오류 발생', true);
    }
});

// 메인 화면 초기화
async function initMain(user) {
    currentUser = user;
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('main-section').style.display = 'grid';
    document.getElementById('nav-user-info').style.display = 'block';
    document.getElementById('user-name').innerText = user.name;
    document.getElementById('user-email').innerText = user.email;
    
    getStats();
    getInterviews();
    getQuestions();
}

// 인터뷰 내역 가져오기
async function getInterviews() {
    try {
        const res = await fetch('/api/users/me/interviews', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        const listEl = document.getElementById('interview-list');
        listEl.innerHTML = '';

        if (result.success && result.data.length > 0) {
            result.data.forEach(it => {
                const item = document.createElement('div');
                item.className = 'list-entry';
                item.onclick = () => viewInterviewResult(it._id);
                
                const date = new Date(it.createdAt).toLocaleDateString();
                const score = it.totalScore ? it.totalScore.toFixed(1) : "0.0";
                const typeBadge = it.type === 'AI' ? 'badge-ai' : 'badge-p2p';

                item.innerHTML = `
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <span class="badge ${typeBadge}">${it.type}</span>
                        <strong style="font-size: 0.95rem;">${it.jobPosition || '일반 면접'}</strong>
                        <span style="font-size: 0.75rem; color: var(--text-light);">${date}</span>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 1.1rem; font-weight: 700; color: var(--primary);">⭐ ${score}</div>
                        <div style="font-size: 0.7rem; color: ${it.status === 'Completed' ? 'var(--success)' : 'var(--accent)'}; font-weight: 600;">${it.status}</div>
                    </div>
                `;
                listEl.appendChild(item);
            });
        } else {
            listEl.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 20px; font-size: 0.85rem;">면접 내역이 없습니다.</p>';
        }
    } catch (err) {
        console.error('내역 로드 실패');
    }
}

// 랜덤 질문 가져오기 (직무 다양성 및 사용자 맞춤화 반영)
async function getQuestions() {
    try {
        // 사용자의 희망 직무가 있으면 쿼리에 포함
        const jobParam = currentUser && currentUser.desiredJob ? `&job=${encodeURIComponent(currentUser.desiredJob)}` : '';
        const res = await fetch(`/api/questions?limit=10${jobParam}`);
        const result = await res.json();
        const listEl = document.getElementById('question-list');
        listEl.innerHTML = '';
        
        if (result.success && result.data.length > 0) {
            // 가져온 질문들을 무작위로 섞음
            const shuffled = result.data.sort(() => 0.5 - Math.random());
            // 그 중 3개만 선택
            const selected = shuffled.slice(0, 3);

            currentQuestionIds = selected.map(q => q._id);
            currentQuestionTitles = selected.map(q => q.title);
            
            selected.forEach(q => {
                const item = document.createElement('div');
                item.className = 'list-entry';
                item.style.cursor = 'default';
                item.innerHTML = `
                    <div style="display: flex; align-items: flex-start; gap: 12px;">
                        <span style="color: var(--primary); font-weight: 800; font-size: 1.1rem;">Q.</span>
                        <span style="font-weight: 500;">${q.title}</span>
                    </div>
                    <span class="badge" style="background: #f1f5f9; color: var(--secondary);">${q.category}</span>
                `;
                listEl.appendChild(item);
            });
            document.getElementById('start-ai-btn').disabled = false;
        } else {
            listEl.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 20px; font-size: 0.9rem;">질문이 없습니다.</p>';
            currentQuestionIds = [];
            document.getElementById('start-ai-btn').disabled = true;
        }
    } catch (err) {
        showMessage('질문 로드 실패', true);
    }
}

// 메시지 표시 업데이트
function showMessage(msg, isError = false) {
    const msgEl = document.getElementById('message');
    msgEl.innerText = msg;
    msgEl.style.display = 'block';
    msgEl.style.background = isError ? 'var(--error)' : 'var(--success)';
    msgEl.style.color = 'white';
    msgEl.style.opacity = '1';
    
    setTimeout(() => {
        msgEl.style.opacity = '0';
        setTimeout(() => { msgEl.style.display = 'none'; }, 300);
    }, 3000);
}

// Socket initialization for matching
let matchingSocket;
let isMatching = false;

function initMatchingSocket() {
    if (!matchingSocket) {
        matchingSocket = io();
        
        matchingSocket.on('match-found', (data) => {
            isMatching = false;
            document.getElementById('matching-status').style.display = 'none';
            document.getElementById('p2p-match-btn').innerText = '파트너 매칭 시작';
            alert(`${data.partner}님과 매칭되었습니다! 면접룸으로 이동합니다.`);
            sessionStorage.setItem('currentRoomId', data.roomId);
            location.href = 'p2p-interview.html';
        });
    }
}

async function toggleP2PMatching() {
    const jobPosInput = document.getElementById('p2p-job-position');
    const jobPosition = jobPosInput.value.trim();
    const statusEl = document.getElementById('matching-status');
    const btnEl = document.getElementById('p2p-match-btn');

    if (!jobPosition) return alert('연습하고 싶은 직무를 입력해주세요.');

    initMatchingSocket();

    if (!isMatching) {
        // 매칭 시작
        isMatching = true;
        statusEl.style.display = 'block';
        btnEl.innerText = '매칭 취소';
        btnEl.style.backgroundColor = 'var(--error)';
        jobPosInput.disabled = true;

        matchingSocket.emit('start-matching', {
            jobPosition,
            userId: currentUser._id,
            userName: currentUser.name
        });
    } else {
        // 매칭 취소
        isMatching = false;
        statusEl.style.display = 'none';
        btnEl.innerText = '파트너 매칭 시작';
        btnEl.style.backgroundColor = 'var(--success)';
        jobPosInput.disabled = false;

        matchingSocket.emit('cancel-matching', jobPosition);
    }
}

// 기존 joinP2PRoom 함수는 제거하거나 유지 (필요 시)

function appendMessage(sender, text, score = null, sentiment = null) {
    const chatMessages = document.getElementById('chat-messages');
    
    const isMe = (sender === currentUser?.name || sender === '나');
    const isAI = (sender === 'AI 면접관' || sender === 'System');
    
    const msgWrapper = document.createElement('div');
    msgWrapper.style.display = 'flex';
    msgWrapper.style.width = '100%';
    msgWrapper.style.marginBottom = '16px';
    msgWrapper.style.justifyContent = isMe ? 'flex-end' : 'flex-start';

    const msgDiv = document.createElement('div');
    msgDiv.style.padding = '12px 16px';
    msgDiv.style.borderRadius = '12px';
    msgDiv.style.maxWidth = '80%';
    msgDiv.style.wordBreak = 'break-word';
    msgDiv.style.boxShadow = 'var(--shadow-sm)';
    
    if (isAI) {
        msgDiv.style.backgroundColor = '#f1f5f9';
        msgDiv.style.color = 'var(--text-main)';
        msgDiv.style.borderBottomLeftRadius = '2px';
    } else if (isMe) {
        msgDiv.style.backgroundColor = 'var(--primary)';
        msgDiv.style.color = 'white';
        msgDiv.style.borderBottomRightRadius = '2px';
    } else {
        msgDiv.style.backgroundColor = '#f8fafc';
        msgDiv.style.border = '1px solid var(--border)';
        msgDiv.style.borderBottomLeftRadius = '2px';
    }

    const nameEl = document.createElement('strong');
    nameEl.style.display = 'block';
    nameEl.style.fontSize = '0.75rem';
    nameEl.style.marginBottom = '4px';
    nameEl.style.opacity = '0.8';
    nameEl.innerText = sender;

    const textEl = document.createElement('div');
    textEl.style.fontSize = '0.9rem';
    textEl.innerText = text;

    msgDiv.appendChild(nameEl);
    msgDiv.appendChild(textEl);

    if (score !== null && score > 0) {
        const infoSmall = document.createElement('div');
        infoSmall.style.marginTop = '8px';
        infoSmall.style.fontSize = '0.75rem';
        infoSmall.style.padding = '4px 8px';
        infoSmall.style.background = 'rgba(0,0,0,0.05)';
        infoSmall.style.borderRadius = '4px';
        infoSmall.innerHTML = `<strong>분석 결과:</strong> 점수 ${score}점 | 감정: ${sentiment}`;
        msgDiv.appendChild(infoSmall);
    }

    msgWrapper.appendChild(msgDiv);
    chatMessages.appendChild(msgWrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function viewInterviewResult(id) {
    try {
        const res = await fetch(`/api/ai/result/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        if (result.success) {
            const it = result.data;
            document.getElementById('chat-section').style.display = 'block';
            const chatMessages = document.getElementById('chat-messages');
            chatMessages.innerHTML = '';
            
            if (it.report) {
                const reportDiv = document.createElement('div');
                reportDiv.className = 'report-container fade-in';
                
                reportDiv.innerHTML = `
                    <div class="report-header">
                        <h4 style="margin: 0; color: var(--primary);">📊 상세 면접 리포트</h4>
                        <span class="badge badge-ai">최종 점수: ${it.totalScore ? it.totalScore.toFixed(1) : "0.0"}점</span>
                    </div>
                    
                    <div class="report-section">
                        <span class="report-label"><i class="fas fa-quote-left"></i> 종합 평가</span>
                        <div class="summary-box">${it.report.overallSummary}</div>
                    </div>

                    <div class="report-section">
                        <span class="report-label">👍 핵심 강점</span>
                        <div class="tag-container">
                            ${it.report.strengths.map(s => `<span class="tag tag-strength">${s}</span>`).join('')}
                        </div>
                    </div>

                    <div class="report-section">
                        <span class="report-label">👎 보완할 점</span>
                        <div class="tag-container">
                            ${it.report.weaknesses.map(w => `<span class="tag tag-weakness">${w}</span>`).join('')}
                        </div>
                    </div>

                    <div class="report-section">
                        <span class="report-label">💡 성장 팁</span>
                        <div class="tag-container">
                            ${it.report.improvementTips.map(t => `<span class="tag tag-tip">${t}</span>`).join('')}
                        </div>
                    </div>
                `;
                chatMessages.appendChild(reportDiv);
            }

            const historyHeader = document.createElement('h5');
            historyHeader.style.textAlign = 'center';
            historyHeader.style.margin = '30px 0 20px';
            historyHeader.style.color = 'var(--text-muted)';
            historyHeader.innerText = '📜 면접 대화 내역';
            chatMessages.appendChild(historyHeader);

            it.chatLogs.forEach(log => {
                appendMessage(
                    log.role === 'user' ? '나' : 'AI 면접관', 
                    log.message, 
                    log.score, 
                    log.sentiment
                );
            });

            chatMessages.scrollTop = 0;
            document.getElementById('chat-section').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (err) {
        alert('내역 로드 실패');
    }
}

// 통계 가져오기
async function getStats() {
    try {
        const res = await fetch('/api/users/me/stats', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        if (result.success) {
            document.getElementById('stat-total').innerText = result.data.totalInterviews;
            document.getElementById('stat-rating').innerText = result.data.avgRating;
        }
    } catch (err) {
        console.error('통계 로드 실패');
    }
}

// AI 면접 시작
async function startAIInterview() {
    const jobPosition = document.getElementById('job-position').value.trim();
    if (!jobPosition) {
        alert('지원하실 직무를 입력해주세요.');
        return;
    }

    if (currentQuestionTitles.length === 0) {
        alert('질문을 먼저 가져와 주세요.');
        return;
    }

    sessionStorage.setItem('jobPosition', jobPosition);
    sessionStorage.setItem('currentQuestionTitles', JSON.stringify(currentQuestionTitles));
    
    // 현재 창에서 이동
    location.href = 'ai-interview.html';
}

// 로그아웃
function logout() {
    localStorage.removeItem('token');
    location.reload();
}

window.onload = async () => {
    if (token) {
        try {
            const res = await fetch('/api/auth/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                initMain(data.data);
            } else {
                logout();
            }
        } catch (err) {
            logout();
        }
    }
};
