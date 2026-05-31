const matchingQueues = {}; // { jobPosition: [socketId, userId, userName] }

const socketHandler = (io) => {
  // 전체 접속자 수 공지 함수
  const broadcastUserCount = () => {
    io.emit('user-count', io.engine.clientsCount);
  };

  io.on('connection', (socket) => {
    console.log('📡 New client connected:', socket.id);
    broadcastUserCount();

    // 1. 매칭 시작 (직종별)
    socket.on('start-matching', ({ jobPosition, userId, userName }) => {
      console.log(`🔍 Matching started for ${userName} (${jobPosition})`);
      
      if (!matchingQueues[jobPosition]) {
        matchingQueues[jobPosition] = [];
      }

      // 대기열에 추가
      matchingQueues[jobPosition].push({ socketId: socket.id, userId, userName });

      // 2명 이상이면 매칭 성사
      if (matchingQueues[jobPosition].length >= 2) {
        const user1 = matchingQueues[jobPosition].shift();
        const user2 = matchingQueues[jobPosition].shift();
        const roomId = `room_${Date.now()}`;

        // 두 사용자에게 매칭 완료 알림 및 방 번호 전송
        io.to(user1.socketId).emit('match-found', { roomId, partner: user2.userName });
        io.to(user2.socketId).emit('match-found', { roomId, partner: user1.userName });

        console.log(`🤝 Match found! Room ${roomId} created for ${user1.userName} & ${user2.userName}`);
      }
    });

    // 매칭 취소
    socket.on('cancel-matching', (jobPosition) => {
      if (matchingQueues[jobPosition]) {
        matchingQueues[jobPosition] = matchingQueues[jobPosition].filter(u => u.socketId !== socket.id);
        console.log(`🚫 Matching cancelled by user`);
      }
    });

    // 기존 룸 입장 (매칭 후 이동 시 호출)
    socket.on('join-room', (roomId, userId, userName) => {
      socket.join(roomId);
      // 나를 제외한 방 사람들에게 입장 알림 (강의 내용: OOO님이 입장했습니다)
      socket.to(roomId).emit('user-connected', { userId, userName });
      console.log(`🏠 ${userName} joined room: ${roomId}`);
    });

    // 입력 중 알림 (강의 내용: OOO님이 입력 중입니다)
    socket.on('typing', (data) => {
      // data: { roomId, userName }
      socket.to(data.roomId).emit('typing', { userName: data.userName });
    });

    socket.on('stop-typing', (data) => {
      socket.to(data.roomId).emit('stop-typing');
    });

    // 2. WebRTC 시그널링: Offer 전송
    socket.on('offer', (data) => {
      // data: { roomId, offer, to }
      socket.to(data.roomId).emit('offer', {
        offer: data.offer,
        from: socket.id
      });
    });

    // 3. WebRTC 시그널링: Answer 전송
    socket.on('answer', (data) => {
      // data: { roomId, answer, to }
      socket.to(data.roomId).emit('answer', {
        answer: data.answer,
        from: socket.id
      });
    });

    // 4. WebRTC 시그널링: ICE Candidate 교환
    socket.on('ice-candidate', (data) => {
      // data: { roomId, candidate, to }
      socket.to(data.roomId).emit('ice-candidate', {
        candidate: data.candidate,
        from: socket.id
      });
    });

    // 5. 실시간 채팅 메시지 ('chat message' 이벤트 이름 적용)
    socket.on('chat message', (data) => {
      // data: { roomId, message, senderName }
      io.to(data.roomId).emit('chat message', {
        message: data.message,
        senderName: data.senderName,
        timestamp: new Date()
      });
    });

    // 6. 면접 질문 동기화
    socket.on('sync-question', (data) => {
      // data: { roomId, question }
      io.to(data.roomId).emit('update-question', {
        question: data.question
      });
    });

    // 7. 연결 종료 처리 강화
    socket.on('disconnecting', () => {
      // 사용자가 속한 방들을 찾아서 상대방에게 알림
      const rooms = Array.from(socket.rooms);
      rooms.forEach(roomId => {
        if (roomId.startsWith('room_')) {
          socket.to(roomId).emit('user-left', { 
            message: '상대방이 퇴장했습니다. 대화가 종료됩니다.',
            socketId: socket.id 
          });
        }
      });
    });

    // 연결 종료
    socket.on('disconnect', () => {
      console.log('🔌 Client disconnected:', socket.id);
      broadcastUserCount();
    });
  });
};

module.exports = socketHandler;
