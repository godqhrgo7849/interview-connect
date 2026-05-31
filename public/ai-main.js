let token = localStorage.getItem('token');
let jobPosition = sessionStorage.getItem('jobPosition');
let currentQuestionTitles = JSON.parse(sessionStorage.getItem('currentQuestionTitles') || '[]');
let chatHistory = [];
let currentInterviewId;
let isFinished = false;
let questionCount = 0; // 질문 횟수 추적 추가

// Voice Variables
let recognition;
let isSTTActive = false;
let isTTSActive = true;

window.onload = async () => {
    if (!token || !jobPosition) {
        alert('잘못된 접근입니다. 메인 페이지로 이동합니다.');
        location.href = '/';
        return;
    }

    document.getElementById('job-title-display').innerText = `지원 직무: ${jobPosition}`;
    updateProgress();
    
    // 첫 메시지 시작
    setTimeout(startInterview, 500); // 약간의 지연 후 시작하여 안정성 확보
    initSTT();
};

function updateProgress() {
    const totalQuestions = 5;
    const progressEl = document.getElementById('interview-progress');
    if (progressEl) {
        progressEl.innerText = `진행 현황: ${questionCount} / ${totalQuestions} 질문 완료`;
    }
}

async function startInterview() {
    try {
        const res = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
                message: "안녕하세요 면접관님, 면접을 시작하고 싶습니다. 첫 번째 질문을 부탁드립니다.", 
                history: [],
                contextQuestions: currentQuestionTitles,
                jobPosition: jobPosition
            })
        });
        const result = await res.json();
        if (result.success) {
            currentInterviewId = result.interviewId;
            appendMessage('AI 면접관', result.data);
            speakText(result.data);
            
            chatHistory.push({ role: "user", parts: [{ text: "면접을 시작하고 싶습니다." }] });
            chatHistory.push({ role: "model", parts: [{ text: result.data }] });
            
            // 질문 횟수 증가 및 UI 업데이트
            questionCount++;
            updateProgress();
        } else {
            appendMessage('System', `AI 연결 오류: ${result.message || '알 수 없는 오류'}. 잠시 후 다시 시도해 주세요.`);
        }
    } catch (err) {
        console.error('AI Start Error:', err);
        appendMessage('System', '서버 연결 실패. 네트워크 상태를 확인하거나 잠시 후 다시 시도해 주세요.');
    }
}

async function sendMessage() {
    if (isFinished) return;
    
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;

    input.value = '';
    
    // 내 메시지 즉시 표시
    const myMsgEl = appendMessage('나', message);
    
    // Typing indicator show
    document.getElementById('typing-indicator').style.display = 'inline-block';
    
    try {
        const res = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
                message, 
                history: chatHistory,
                contextQuestions: currentQuestionTitles,
                interviewId: currentInterviewId,
                jobPosition: jobPosition
            })
        });
        const result = await res.json();
        
        // Typing indicator hide
        document.getElementById('typing-indicator').style.display = 'none';

        if (result.success) {
            currentInterviewId = result.interviewId;
            
            // 내 메시지에 점수와 감정 추가
            if (result.score > 0) {
                const metaEl = myMsgEl.querySelector('.bubble-meta');
                metaEl.innerHTML += ` <span class="score-pill">⭐ ${result.score} | ${result.sentiment}</span>`;
            }

            appendMessage('AI 면접관', result.data);
            speakText(result.data);
            
            chatHistory.push({ role: "user", parts: [{ text: message }] });
            chatHistory.push({ role: "model", parts: [{ text: result.data }] });

            // 질문 횟수 증가 및 UI 업데이트
            if (!result.isFinished) {
                questionCount++;
                updateProgress();
            }

            if (result.isFinished) {
                isFinished = true;
                appendMessage('System', '면접이 종료되었습니다. 결과를 분석합니다.');
                if (result.report) {
                    setTimeout(() => {
                        alert(`면접 리포트가 생성되었습니다!\n전체 총평: ${result.report.overallSummary}`);
                        if (window.opener) window.opener.location.reload();
                    }, 1000);
                }
            }
        } else {
            appendMessage('System', `응답 실패: ${result.message || 'AI가 대답할 수 없는 상태입니다.'}`);
        }
    } catch (err) {
        document.getElementById('typing-indicator').style.display = 'none';
        console.error('AI Chat Error:', err);
        appendMessage('System', '서버 통신 오류가 발생했습니다.');
    }
}

function appendMessage(sender, text, score = null, sentiment = null) {
    const chatMessages = document.getElementById('chat-messages');
    
    // 로딩 메시지 제거 (첫 메시지 시)
    const loader = chatMessages.querySelector('div[style*="margin-top: 150px"]');
    if (loader) {
        chatMessages.innerHTML = '';
    }

    const isAI = (sender === 'AI 면접관' || sender === 'System');
    const bubbleType = isAI ? 'ai-bubble' : 'user-bubble';

    const msgWrapper = document.createElement('div');
    msgWrapper.className = `message-bubble ${bubbleType}`;

    const innerDiv = document.createElement('div');
    innerDiv.className = 'bubble-inner';
    innerDiv.innerText = text;

    const metaDiv = document.createElement('div');
    metaDiv.className = 'bubble-meta';
    metaDiv.innerHTML = `<strong>${sender}</strong>`;
    
    if (score !== null && score > 0) {
        metaDiv.innerHTML += ` <span class="score-pill">⭐ ${score} | ${sentiment}</span>`;
    }

    msgWrapper.appendChild(innerDiv);
    msgWrapper.appendChild(metaDiv);
    
    chatMessages.appendChild(msgWrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return msgWrapper;
}

function initSTT() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.lang = 'ko-KR';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            document.getElementById('chat-input').value = text;
            toggleSTT(); 
            sendMessage(); 
        };

        recognition.onerror = (event) => {
            console.error('STT Error:', event.error);
            toggleSTT();
        };
    }
}

function toggleSTT() {
    if (!recognition) return alert('이 브라우저는 음성 입력을 지원하지 않습니다.');
    
    isSTTActive = !isSTTActive;
    const btn = document.getElementById('stt-btn');
    if (isSTTActive) {
        recognition.start();
        btn.innerText = '🛑 중단하기';
        btn.style.backgroundColor = '#ff7675';
    } else {
        recognition.stop();
        btn.innerText = '🎤 음성 입력';
        btn.style.backgroundColor = '#fab1a0';
    }
}

function toggleTTS() {
    isTTSActive = !isTTSActive;
    document.getElementById('tts-toggle').innerText = `🔊 AI 음성: ${isTTSActive ? 'ON' : 'OFF'}`;
}

function speakText(text) {
    if (!isTTSActive) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    window.speechSynthesis.speak(utterance);
}

// 엔터키 지원
document.getElementById('chat-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});
