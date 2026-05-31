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
      1. **첫 번째 대화(면접 시작):** 반드시 간단한 인사와 함께 '자기소개' 또는 '해당 직무에 지원하게 된 동기'를 먼저 물어보며 아이스브레이킹을 하세요. 첫판부터 전문적이고 어려운 질문을 던지지 마십시오.
      2. **직무 적합성:** 두 번째 질문부터 지원 직무([${jobPosition}])의 특성에 맞는 실무 질문을 하세요. IT 직군이 아니면 기술 용어 사용을 금지합니다.
      3. **대화 흐름:** 사용자의 답변을 경청하고 그에 따른 '꼬리 질문'을 1~2회 섞어 대화의 연속성을 유지하세요.
      4. **종료 조건:** 질문이 5~6회 정도 진행되면 면접을 종료하고 'isFinished: true'와 함께 상세 리포트를 작성하세요.
      
      응답 형식(JSON):
      {
        "aiResponse": "지원자에게 건네는 말 (인사/피드백/질문 포함)",
        "score": 0~100점 사이의 이번 답변 점수,
        "sentiment": "긍정/부정/중립 등 감정",
        "isFinished": true/false,
        "report": {
          "strengths": ["강점"],
          "weaknesses": ["약점"],
          "improvementTips": ["팁"],
          "overallSummary": "전체적인 총평"
        }
      }`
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
