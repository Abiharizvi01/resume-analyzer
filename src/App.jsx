import { useState } from 'react';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist/build/pdf';
import axios from 'axios';

// This is a required step for pdf.js to work.
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

function App() {
  // State to hold the extracted text from the resume
  const [resumeText, setResumeText] = useState('');
  // State for the job description text area
  const [jobText, setJobText] = useState('');
  // State to hold the name of the uploaded file
  const [fileName, setFileName] = useState('');
  // State for the AI's analysis result
  const [analysisResult, setAnalysisResult] = useState('');
  // State to manage the loading spinner
  const [isLoading, setIsLoading] = useState(false);
  // State to display any errors
  const [error, setError] = useState('');

  // This function is triggered when a user selects a file
  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) {
      return;
    }

    setFileName(file.name);
    setError(''); // Clear previous errors
    setResumeText(''); // Clear previous resume text

    // Check the file type
    if (file.type === 'application/pdf') {
      // Handle PDF file
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const typedArray = new Uint8Array(e.target.result);
          const pdf = await pdfjsLib.getDocument(typedArray).promise;
          let text = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            text += content.items.map(item => item.str).join(' ') + '\n';
          }
          setResumeText(text);
        } catch (err) {
          setError('Failed to parse PDF file. It might be corrupted or protected.');
          console.error(err);
        }
      };
      reader.readAsArrayBuffer(file);

    } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // Handle .docx file
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target.result;
          const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
          setResumeText(result.value);
        } catch (err) {
          setError('Failed to parse .docx file.');
          console.error(err);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setError('Unsupported file type. Please upload a .pdf or .docx file.');
    }
  };

  // This function is triggered when the "Analyze" button is clicked
  const handleAnalyze = async () => {
    if (!resumeText || !jobText) {
      setError('Please upload a resume and paste a job description.');
      return;
    }
    setIsLoading(true);
    setError('');
    setAnalysisResult('');

    try {
      // The endpoint for our serverless function (which we will create next)
      const response = await axios.post('/api/analyze', {
        resume: resumeText,
        jobDescription: jobText,
      });
      // The AI response can contain markdown, so we'll handle it later
      setAnalysisResult(response.data.analysis);
    } catch (err) {
      setError('Failed to get analysis. The server might be busy. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-100 min-h-screen font-sans">
      <main className="max-w-4xl mx-auto p-4 sm:p-8">
        <header className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-800">AI Resume Analyzer</h1>
          <p className="text-slate-600 mt-2">Upload your resume and paste a job description to see your match score.</p>
        </header>

        <div className="bg-white p-6 sm:p-8 rounded-xl shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* File Upload Section */}
            <div>
              <h2 className="text-xl font-semibold mb-2 text-slate-700">1. Upload Your Resume</h2>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  onChange={handleFileChange}
                  accept=".pdf,.docx"
                />
                <label htmlFor="file-upload" className="cursor-pointer bg-slate-200 text-slate-800 font-semibold py-2 px-4 rounded-lg hover:bg-slate-300">
                  Choose File
                </label>
                <p className="text-sm text-slate-500 mt-2">
                  {fileName ? `File: ${fileName}` : '(.pdf or .docx)'}
                </p>
              </div>
            </div>

            {/* Job Description Section */}
            <div>
              <h2 className="text-xl font-semibold mb-2 text-slate-700">2. Job Description</h2>
              <textarea
                className="w-full h-40 p-4 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Paste the job description here..."
                value={jobText}
                onChange={(e) => setJobText(e.target.value)}
              />
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={isLoading}
            className="w-full mt-8 bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-slate-400 transition-colors"
          >
            {isLoading ? 'Analyzing...' : 'Analyze Now'}
          </button>
        </div>

        {error && <div className="mt-6 text-center text-red-500 font-semibold">{error}</div>}

        {/* Results Section */}
        {analysisResult && (
          <div className="bg-white mt-8 p-6 sm:p-8 rounded-xl shadow-lg">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Analysis Result</h2>
            <div className="text-slate-700 whitespace-pre-wrap">{analysisResult}</div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;