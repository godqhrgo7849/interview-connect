const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const Question = require('./models/questionModel');

const sampleQuestions = [
  // Frontend
  { category: 'Frontend', title: 'React의 Virtual DOM에 대해 설명해주세요.', difficulty: 'Medium' },
  { category: 'Frontend', title: 'CSR과 SSR의 차이점을 설명하고 각각의 장단점을 말씀해주세요.', difficulty: 'Hard' },
  
  // Backend
  { category: 'Backend', title: 'RESTful API의 설계 원칙 6가지는 무엇인가요?', difficulty: 'Hard' },
  { category: 'Backend', title: 'JWT(JSON Web Token)의 구조와 보안적 고려사항을 말씀해주세요.', difficulty: 'Medium' },

  // Accounting / General Affairs (회사계)
  { category: 'Accounting', title: '재무제표의 3대 요소(재무상태표, 손익계산서, 현금흐름표)의 유기적인 관계를 설명해주세요.', difficulty: 'Medium' },
  { category: 'Accounting', title: '회계 감사 시 가장 중요하게 생각하는 원칙과 그 이유는 무엇인가요?', difficulty: 'Hard' },
  { category: 'General Affairs', title: '비용 절감을 위해 가장 먼저 검토해야 할 경영 항목은 무엇이라고 생각하시나요?', difficulty: 'Medium' },
  
  // Sales / Marketing
  { category: 'Sales', title: '자사 제품을 전혀 모르는 잠재 고객에게 1분 안에 매력을 어필해보세요.', difficulty: 'Hard' },
  { category: 'Marketing', title: '최근에 가장 인상 깊게 본 마케팅 캠페인은 무엇이며, 성공 요인은 무엇이라 생각하시나요?', difficulty: 'Medium' },
  
  // Human Resources
  { category: 'HR', title: '팀 내 갈등이 발생했을 때 인사 담당자로서 어떻게 중재하시겠습니까?', difficulty: 'Medium' },
  { category: 'HR', title: '회사 문화와 적합하지 않은 우수한 성과자를 어떻게 관리하시겠습니까?', difficulty: 'Hard' },
  
  // Design
  { category: 'Design', title: 'UX 디자인에서 가장 중요하게 생각하는 요소는 무엇이며 그 이유는 무엇인가요?', difficulty: 'Medium' },
  { category: 'Design', title: '디자인 피드백이 본인의 의도와 다를 때 어떻게 소통하시겠습니까?', difficulty: 'Easy' },

  // Mobile
  { category: 'Mobile', title: '안드로이드와 iOS의 디자인 가이드라인 차이에 대해 설명해주세요.', difficulty: 'Medium' },
  { category: 'Mobile', title: '모바일 환경에서 네트워크 지연이나 오프라인 상태를 어떻게 처리하시겠습니까?', difficulty: 'Hard' },

  // Data Science
  { category: 'Data Science', title: '오버피팅(Overfitting)과 언더피팅(Underfitting)의 차이와 해결 방법을 설명해주세요.', difficulty: 'Medium' },
  { category: 'Data Science', title: '데이터 전처리 과정에서 가장 중요하다고 생각하는 단계는 무엇인가요?', difficulty: 'Easy' },
  
  // Behavioral (Common)
  { category: 'Common', title: '가장 힘들었던 프로젝트 경험과 그것을 극복한 과정을 말씀해 주세요.', difficulty: 'Easy' },
  { category: 'Common', title: '동료와 의견 충돌이 발생했을 때 본인만의 해결 방법은 무엇인가요?', difficulty: 'Medium' }
];

const seedData = async () => {
  try {
    const dns = require('dns');
    dns.setServers(['8.8.8.8']);

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB for seeding');

    await Question.deleteMany();
    console.log('🗑️ Existing questions cleared');

    await Question.insertMany(sampleQuestions);
    console.log('✨ Job-diverse questions inserted successfully');

    process.exit();
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedData();
