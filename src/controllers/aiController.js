const { GoogleGenerativeAI } = require('@google/generative-ai');
const Interview = require('../models/interviewModel');
const User = require('../models/userModel');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// AI 면접관과 대화하기
exports.chatWithAI = async (req, res) => {
  try {
    const { message, history, contextQuestions, interviewId, jobPosition } = req.body;
    const userId = req.user.id;

    console.log(`🤖 AI Chat Request from User: ${userId}`);
    console.log(`- Job: ${jobPosition}`);
    console.log(`- Message: ${message}`);

    if (!process.env.GEMINI_API_KEY) {
      console.error('❌ Missing GEMINI_API_KEY in environment variables');
      return res.status(500).json({ success: false, message: '서버 설정 오류: API 키가 없습니다.' });
    }

    const model = genAI.getGenerativeModel({ 
      model: "gemini-flash-latest",
      generationConfig: { 
        responseMimeType: "application/json",
        temperature: 0.7
      },
      systemInstruction: `당신은 면접 대상 직무에 정통한 전문 면접관입니다. 
      지원 직무: [${jobPosition || '일반 사무'}]
      질문 후보 리스트: [${(contextQuestions || []).join(', ')}]
      
      **면접 진행 가이드라인:**
      1. **첫 번째 대화(면접 시작):** 반드시 간단한 인사와 함께 '자기소개'를 먼저 물어보며 아이스브레이킹을 하세요.
      2. **질문 횟수 제한:** 전체 질문은 총 5~6회로 제한합니다. 현재 대화의 질문 횟수를 스스로 체크하세요.
      3. **종료 조건:** 5번째 또는 6번째 답변을 받은 후에는 추가 질문을 하지 말고 반드시 면접을 종료하세요.
      4. **종료 시 응답:** 면접을 종료할 때는 'isFinished: true'로 설정하고, 'aiResponse'에는 "수고하셨습니다. 면접을 종료합니다."라는 메시지를 담으세요. 또한 'report' 필드에 상세 피드백을 작성하세요.
      5. **진행 중 응답:** 면접 진행 중에는 'isFinished: false'로 설정하고 'report'는 null로 보내세요.`
    });

    const chat = model.startChat({
      history: (history || []).map(h => ({
        role: h.role,
        parts: h.parts
      }))
    });

    const result = await chat.sendMessage(message);
    const response = await result.response;
    let responseText = response.text();
    
    console.log('📡 AI Raw Response received');
    
    // JSON 추출 (더 강력한 정규식 및 정제 로직)
    let jsonResponse;
    try {
      // 1. JSON 형태의 문자열만 추출 ({...})
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        let cleanedJson = jsonMatch[0];
        // 2. 혹시 모를 중복 괄호(}})나 뒤의 찌꺼기 제거
        let braceCount = 0;
        let lastBraceIndex = -1;
        for (let i = 0; i < cleanedJson.length; i++) {
          if (cleanedJson[i] === '{') braceCount++;
          if (cleanedJson[i] === '}') {
            braceCount--;
            if (braceCount === 0) {
              lastBraceIndex = i;
              break;
            }
          }
        }
        if (lastBraceIndex !== -1) {
          cleanedJson = cleanedJson.substring(0, lastBraceIndex + 1);
        }
        jsonResponse = JSON.parse(cleanedJson);
      } else {
        throw new Error('JSON format not found');
      }
    } catch (parseError) {
      console.error('❌ AI JSON Parse Error:', parseError.message, 'Raw Text:', responseText);
      jsonResponse = {
        aiResponse: responseText.replace(/\{[\s\S]*\}/, '').trim() || 'AI 응답 형식이 올바르지 않습니다.',
        score: 0,
        sentiment: "Neutral",
        isFinished: false
      };
    }

    // 인터뷰 세션 업데이트 또는 생성
    let currentInterview;
    if (interviewId) {
      currentInterview = await Interview.findById(interviewId);
    } 
    
    if (!currentInterview) {
      currentInterview = await Interview.create({
        user: userId,
        type: 'AI',
        jobPosition: jobPosition,
        status: 'In-Progress'
      });
      console.log(`🆕 New Interview Session Created: ${currentInterview._id}`);
    }

    // 채팅 로그 저장 (user, model)
    currentInterview.chatLogs.push(
      { role: 'user', message: message, score: jsonResponse.score || 0, sentiment: jsonResponse.sentiment || "Neutral" },
      { role: 'model', message: jsonResponse.aiResponse || responseText }
    );

    if (jsonResponse.isFinished) {
      currentInterview.status = 'Completed';
      currentInterview.endTime = new Date();
      currentInterview.report = jsonResponse.report;
      
      const userScores = currentInterview.chatLogs
        .filter(log => log.role === 'user' && log.score > 0)
        .map(log => log.score);
      
      currentInterview.totalScore = userScores.length > 0 
        ? userScores.reduce((a, b) => a + b, 0) / userScores.length 
        : 0;
      console.log(`🏁 Interview Finished: ${currentInterview._id}`);
    }

    await currentInterview.save();

    res.json({
      success: true,
      data: jsonResponse.aiResponse,
      interviewId: currentInterview._id,
      score: jsonResponse.score,
      sentiment: jsonResponse.sentiment,
      isFinished: jsonResponse.isFinished,
      report: jsonResponse.report
    });
  } catch (error) {
    console.error('❌ AI Chat Error Full Details:', error);
    // 상세 에러 메시지 추출
    let errorMsg = 'AI 서비스 연결 실패';
    if (error.message) errorMsg += `: ${error.message}`;
    
    res.status(500).json({ 
      success: false, 
      message: errorMsg
    });
  }
};

// 인터뷰 종료 및 최종 결과 조회
exports.getInterviewResult = async (req, res) => {
  try {
    const { id } = req.params;
    const interview = await Interview.findById(id).populate('user', 'name email');
    
    if (!interview) {
      return res.status(404).json({ success: false, message: '인터뷰를 찾을 수 없습니다.' });
    }

    res.json({ success: true, data: interview });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
