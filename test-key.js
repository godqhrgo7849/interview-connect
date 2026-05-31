const { GoogleGenerativeAI } = require('@google/generative-ai');

// Hardcoded key for testing (from user's response)
const key = 'AIzaSyCGkFUTtPqZmSPD0nKUl80yN7sKiKxx7rU';
const genAI = new GoogleGenerativeAI(key);

async function listModels() {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
    const data = await response.json();
    console.log('Available Models:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error listing models:', error);
  }
}

listModels();
