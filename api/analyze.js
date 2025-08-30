import axios from 'axios';

// This is the main function that Vercel will run
export default async function handler(request, response) {
  // We only want to handle POST requests from our frontend
  if (request.method !== 'POST') {
    return response.status(405).json({ message: 'Only POST requests are allowed' });
  }

  const { resume, jobDescription } = request.body;

  // Your secret Gemini API key, which we will store in Vercel's Environment Variables
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  
  if (!GEMINI_API_KEY) {
    return response.status(500).json({ message: 'API key not configured' });
  }

  const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`;
  
  // This is the instruction we give to the AI.
  // A well-crafted prompt is key to getting a good result.
  const prompt = `
    You are an expert HR recruitment assistant. Your task is to analyze a resume against a job description.
    Provide a detailed analysis in the following format, using markdown for formatting:

    **Overall Match Score:** [Give a score from 0% to 100% representing how well the resume matches the job description.]

    ---

    ### **Strengths & Skill Alignment:**
    * [List 3-5 key skills or experiences from the resume that are a strong match for the job description.]
    * [Another strength...]
    * [And another...]

    ---

    ### **Areas for Improvement & Missing Keywords:**
    * [List 2-4 important keywords or qualifications from the job description that are missing from the resume.]
    * [Another missing keyword...]

    ---

    ### **Summary:**
    [Provide a brief, 2-3 sentence summary of the candidate's suitability for the role.]

    Here is the data:
    ---
    **RESUME TEXT:**
    ${resume}
    ---
    **JOB DESCRIPTION TEXT:**
    ${jobDescription}
    ---
  `;

  try {
    const geminiResponse = await axios.post(GEMINI_API_URL, {
      contents: [{
        parts: [{
          text: prompt
        }]
      }]
    });

    // Extract the text from the AI's response
    const analysisText = geminiResponse.data.candidates[0].content.parts[0].text;
    
    // Send the analysis back to the frontend
    response.status(200).json({ analysis: analysisText });

  } catch (error) {
    // Log the detailed error on the server for debugging
    console.error('Error calling Gemini API:', error.response ? error.response.data : error.message);
    // Send a generic error message back to the user
    response.status(500).json({ message: 'An error occurred while communicating with the AI service.' });
  }
}