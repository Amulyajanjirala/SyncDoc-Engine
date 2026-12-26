const axios = require('axios');

async function chat(messages) {
  if (!process.env.NVIDIA_API_KEY) {
    const error = new Error('NVIDIA_API_KEY is not configured');
    error.statusCode = 503;
    throw error;
  }
  try {
    const response = await axios.post(
      process.env.NVIDIA_API_URL || 'https://integrate.api.nvidia.com/v1/chat/completions',
      {
        model: process.env.NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct',
        messages,
        temperature: 0.2,
        max_tokens: 1024,
        stream: false,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        timeout: 45000,
      }
    );
    return response.data?.choices?.[0]?.message?.content || '';
  } catch (error) {
    if (error.response) {
      const friendly = new Error(error.response.data?.error?.message || 'NVIDIA API request failed');
      friendly.statusCode = error.response.status === 401 ? 502 : error.response.status;
      throw friendly;
    }
    throw new Error(error.code === 'ECONNABORTED' ? 'NVIDIA API request timed out' : 'Unable to reach NVIDIA API');
  }
}

module.exports = { chat };
