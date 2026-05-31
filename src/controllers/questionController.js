const Question = require('../models/questionModel');

// 직군별 랜덤 면접 질문 리스트 조회
exports.getRandomQuestions = async (req, res) => {
  try {
    const { category, job, limit = 5 } = req.query;
    
    let query = {};
    
    if (category) {
      query.category = category;
    } else if (job) {
      // 희망 직무(job)가 제공된 경우
      const categoryMap = {
        '프론트엔드': 'Frontend',
        '백엔드': 'Backend',
        '개발자': ['Frontend', 'Backend'], // '개발자' 입력 시 IT 전반 허용
        '데이터': 'Data Science',
        '모바일': 'Mobile',
        '디자인': 'Design',
        '회계': 'Accounting',
        '회사계': 'Accounting',
        '경영': 'General Affairs',
        '영업': 'Sales',
        '마케팅': 'Marketing',
        '인사': 'HR',
        '공통': 'Common'
      };

      const matchedValue = categoryMap[job] || Object.keys(categoryMap).find(key => job.includes(key) || key.includes(job)) && categoryMap[Object.keys(categoryMap).find(key => job.includes(key) || key.includes(job))];

      if (Array.isArray(matchedValue)) {
        query.category = { $in: matchedValue };
      } else if (matchedValue) {
        query.category = matchedValue;
      } else {
        // 매칭되는 카테고리가 없으면 제목/카테고리에서 검색
        query.$or = [
          { category: new RegExp(job, 'i') },
          { title: new RegExp(job, 'i') }
        ];
      }
    }

    // MongoDB의 aggregate를 사용하여 랜덤하게 샘플링
    let questions = await Question.aggregate([
      { $match: query },
      { $sample: { size: parseInt(limit) } }
    ]);

    // 검색 결과가 부족할 때만 'Common' 질문 추가 (다른 직무 질문은 섞지 않음)
    if (questions.length < 3 && query.category !== 'Common') {
      const commonQuestions = await Question.aggregate([
        { $match: { category: 'Common' } },
        { $sample: { size: 3 } }
      ]);
      // 기존 결과와 합치되 중복 제거 및 셔플
      questions = [...questions, ...commonQuestions].slice(0, parseInt(limit));
    }

    res.json({
      success: true,
      count: questions.length,
      data: questions
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 질문 추가 (관리자용 또는 테스트용)
exports.createQuestion = async (req, res) => {
  try {
    const { category, title, difficulty } = req.body;
    const question = await Question.create({ category, title, difficulty });
    
    res.status(201).json({
      success: true,
      data: question
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
