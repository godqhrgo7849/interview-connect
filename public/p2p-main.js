let socket;
let localStream;
let peerConnection;
let currentRoomId = sessionStorage.getItem('currentRoomId');
let token = localStorage.getItem('token');
let currentUser;
let typingTimeout;

const rtcConfig = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
};

window.onload = async () => {
    if (!token || !currentRoomId) {
        alert('잘못된 접근입니다.');
        window.close();
        return;
    }

    document.getElementById('room-title').innerText = `방 번호: ${currentRoomId}`;

    // 사용자 정보 로드
    try {
        const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
            currentUser = data.data;
            initSocket();
            initMedia();
        } else {
            alert('인증이 필요합니다.');
            window.close();
        }
    } catch (err) {
        window.close();
    }
};

async function initMedia() {
    try {
        appendMessage('System', '카메라 및 마이크 권한을 요청 중입니다...');
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        document.getElementById('local-video').srcObject = localStream;
        
        initPeerConnection();
        // 수정: userName도 함께 보냄
        socket.emit('join-room', currentRoomId, currentUser._id, currentUser.name);
        appendMessage('System', '미디어 연결 성공. 방에 입장합니다.');
    } catch (err) {
        console.error('Media Error:', err);
        appendMessage('System', '⚠️ 카메라/마이크 권한이 거부되었거나 장치를 찾을 수 없습니다.');
        alert('카메라/마이크 권한이 필요합니다.');
    }
}

function initSocket() {
    socket = io();

    // 전체 접속자 수 수신 (강의 내용)
    socket.on('user-count', (count) => {
        const countEl = document.getElementById('user-count-display');
        if (countEl) countEl.innerText = `현재 접속자: ${count}명`;
    });

    socket.on('room-full', (data) => {
        alert(data.message);
        window.close();
    });

    // 수정: data가 객체로 옴 { userId, userName }
    socket.on('user-connected', async (data) => {
        appendMessage('System', `${data.userName}님이 입장했습니다.`);
        document.getElementById('remote-placeholder').style.display = 'none';
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        socket.emit('offer', { roomId: currentRoomId, offer });
    });

    // 입력 중 알림 수신 (강의 내용)
    socket.on('typing', (data) => {
        const typingEl = document.getElementById('typing-indicator');
        if (typingEl) {
            typingEl.innerText = `${data.userName}님이 입력 중입니다...`;
            typingEl.style.display = 'block';
        }
    });

    socket.on('stop-typing', () => {
        const typingEl = document.getElementById('typing-indicator');
        if (typingEl) typingEl.style.display = 'none';
    });

    socket.on('offer', async (data) => {
        document.getElementById('remote-placeholder').style.display = 'none';
        await peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        socket.emit('answer', { roomId: currentRoomId, answer });
    });

    socket.on('answer', async (data) => {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
    });

    socket.on('ice-candidate', async (data) => {
        try {
            await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (e) {
            console.error('ICE Candidate error', e);
        }
    });

    // 채팅 이벤트 이름 변경
    socket.on('chat message', (data) => {
        appendMessage(data.senderName, data.message);
    });

    // 질문 동기화 수신
    socket.on('update-question', (data) => {
        document.getElementById('p2p-question-display').innerText = data.question;
        appendMessage('System', `추천 질문: ${data.question}`);
    });

    // 상대방 퇴장 알림 수신
    socket.on('user-left', (data) => {
        appendMessage('System', data.message);
        // 비디오 스트림 정지
        if (document.getElementById('remote-video').srcObject) {
            document.getElementById('remote-video').srcObject = null;
        }
        document.getElementById('remote-placeholder').style.display = 'flex';
        document.getElementById('remote-placeholder').innerText = '상대방이 나갔습니다.';
        
        // 3초 후 창을 닫거나 메인으로 이동 안내
        setTimeout(() => {
            alert('상대방과의 연결이 끊어졌습니다. 대기실로 이동합니다.');
            window.location.href = '/';
        }, 3000);
    });
}

// 랜덤 질문 가져오기 및 동기화
async function fetchRandomQuestion() {
    try {
        const res = await fetch('/api/questions?limit=15'); 
        const result = await res.json();
        
        if (result.success && result.data.length > 0) {
            const randomIndex = Math.floor(Math.random() * result.data.length);
            const randomQuestion = result.data[randomIndex].title;
            
            // 소켓을 통해 방의 모든 인원에게 질문 전송
            socket.emit('sync-question', {
                roomId: currentRoomId,
                question: randomQuestion
            });
        } else {
            alert('데이터베이스에 질문이 없습니다. 먼저 질문을 등록해 주세요.');
        }
    } catch (err) {
        console.error('질문 로드 실패:', err);
        alert('질문을 가져오는 중 서버 오류가 발생했습니다.');
    }
}

function initPeerConnection() {
    peerConnection = new RTCPeerConnection(rtcConfig);

    localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStream);
    });

    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit('ice-candidate', { roomId: currentRoomId, candidate: event.candidate });
        }
    };

    peerConnection.ontrack = (event) => {
        document.getElementById('remote-video').srcObject = event.streams[0];
    };
}

function sendMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;

    socket.emit('chat message', {
        roomId: currentRoomId,
        message,
        senderName: currentUser.name
    });
    input.value = '';
    // 전송 시 입력 중지 알림
    socket.emit('stop-typing', { roomId: currentRoomId });
}

function appendMessage(sender, text) {
    const chatMessages = document.getElementById('chat-messages');
    
    // 로딩 문구 제거
    const placeholder = chatMessages.querySelector('div[style*="margin-top: 20px"]');
    if (placeholder) placeholder.remove();

    const msgWrapper = document.createElement('div');
    msgWrapper.style.display = 'flex';
    msgWrapper.style.width = '100%';
    msgWrapper.style.marginBottom = '12px';
    
    const isMe = (sender === currentUser?.name || sender === '나');
    msgWrapper.style.justifyContent = isMe ? 'flex-end' : 'flex-start';

    const msgDiv = document.createElement('div');
    msgDiv.style.padding = '10px 14px';
    msgDiv.style.borderRadius = '12px';
    msgDiv.style.maxWidth = '85%';
    msgDiv.style.wordBreak = 'break-word';
    msgDiv.style.boxShadow = 'var(--shadow-sm)';
    
    if (isMe) {
        msgDiv.style.backgroundColor = 'var(--primary)';
        msgDiv.style.color = 'white';
        msgDiv.style.borderBottomRightRadius = '2px';
    } else if (sender === 'System') {
        msgDiv.style.backgroundColor = '#f1f5f9';
        msgDiv.style.color = 'var(--text-muted)';
        msgDiv.style.fontSize = '0.85rem';
        msgDiv.style.alignSelf = 'center';
        msgDiv.style.textAlign = 'center';
        msgDiv.style.width = '90%';
    } else {
        msgDiv.style.backgroundColor = 'white';
        msgDiv.style.border = '1px solid var(--border)';
        msgDiv.style.color = 'var(--text-main)';
        msgDiv.style.borderBottomLeftRadius = '2px';
    }

    const nameEl = document.createElement('strong');
    nameEl.style.display = 'block';
    nameEl.style.fontSize = '0.7rem';
    nameEl.style.marginBottom = '4px';
    nameEl.style.opacity = '0.8';
    nameEl.innerText = sender;

    const textEl = document.createElement('div');
    textEl.style.fontSize = '0.9rem';
    textEl.innerText = text;

    if (sender !== 'System') msgDiv.appendChild(nameEl);
    msgDiv.appendChild(textEl);

    msgWrapper.appendChild(msgDiv);
    chatMessages.appendChild(msgWrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function toggleCamera() {
    const videoTrack = localStream.getVideoTracks()[0];
    videoTrack.enabled = !videoTrack.enabled;
    document.getElementById('toggle-cam').innerText = videoTrack.enabled ? '카메라 끄기' : '카메라 켜기';
}

function toggleMic() {
    const audioTrack = localStream.getAudioTracks()[0];
    audioTrack.enabled = !audioTrack.enabled;
    document.getElementById('toggle-mic').innerText = audioTrack.enabled ? '마이크 끄기' : '마이크 켜기';
}

// 입력 필드 이벤트 리스너 수정
document.getElementById('chat-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// 입력 중(typing) 감지 로직 추가
document.getElementById('chat-input').addEventListener('input', () => {
    socket.emit('typing', { roomId: currentRoomId, userName: currentUser.name });
    
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        socket.emit('stop-typing', { roomId: currentRoomId });
    }, 2000); // 2초간 입력 없으면 중단 알림
});
