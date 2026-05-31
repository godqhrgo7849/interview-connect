const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: ['Frontend', 'Backend', 'Data Science', 'Mobile', 'Design', 'Accounting', 'General Affairs', 'Sales', 'Marketing', 'HR', 'Common']
  },
  title: {
    type: String,
    required: [true, '질문 내용을 입력해주세요.']
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Question', questionSchema);
