const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// 회원가입
exports.signup = async (req, res) => {
  try {
    const { email, password, name, desiredJob } = req.body;
    console.log('📝 회원가입 시도:', email);

    // 1. 이메일 도메인 검증 (실제 존재하는 서비스 위주)
    const allowedDomains = ['gmail.com', 'naver.com', 'daum.net', 'kakao.com', 'hanmail.net', 'outlook.com', 'icloud.com'];
    const emailDomain = email.split('@')[1];
    
    if (!allowedDomains.includes(emailDomain)) {
      return res.status(400).json({ 
        success: false, 
        message: `사용 가능한 이메일 도메인이 아닙니다. (${allowedDomains.join(', ')} 사용 가능)` 
      });
    }

    // 2. 비밀번호 길이 검증 (8자 이상 15자 이하)
    if (password.length < 8 || password.length > 15) {
      return res.status(400).json({ 
        success: false, 
        message: '비밀번호는 8자 이상 15자 이하로 설정해야 합니다.' 
      });
    }

    // 중복 확인
    const userExists = await User.findOne({ email });
    if (userExists) {
      console.log('⚠️ 이미 가입된 이메일:', email);
      return res.status(400).json({ success: false, message: '이미 가입된 이메일입니다.' });
    }

    const user = await User.create({ email, password, name, desiredJob });
    console.log('✅ 회원가입 성공:', email);

    res.status(201).json({
      success: true,
      data: { id: user._id, email: user.email, name: user.name, desiredJob: user.desiredJob }
    });
  } catch (error) {
    console.error('❌ 회원가입 에러:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 로그인
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('🔑 로그인 시도:', email);

    // 1. 사용자 확인
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ 사용자 없음:', email);
      return res.status(401).json({ success: false, message: '존재하지 않는 계정입니다.' });
    }

    // 2. 비밀번호 확인
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      console.log('❌ 비밀번호 불일치:', email);
      return res.status(401).json({ success: false, message: '비밀번호가 일치하지 않습니다.' });
    }

    // 3. 토큰 발급
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );

    console.log('✅ 로그인 성공:', email);
    res.json({
      success: true,
      token,
      user: { 
        id: user._id, 
        email: user.email, 
        name: user.name,
        desiredJob: user.desiredJob
      }
    });
  } catch (error) {
    console.error('❌ 로그인 에러:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 내 프로필 조회
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 프로필 및 이력서 업데이트
exports.updateProfile = async (req, res) => {
  try {
    const { name, resume } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, resume },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
