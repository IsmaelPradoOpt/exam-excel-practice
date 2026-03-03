import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Upload from './pages/Upload';
import ExamSetup from './pages/ExamSetup';
import PracticeMode from './pages/PracticeMode';
import TestMode from './pages/TestMode';
import Results from './pages/Results';
import History from './pages/History';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/setup" element={<ExamSetup />} />
        <Route path="/practice" element={<PracticeMode />} />
        <Route path="/test" element={<TestMode />} />
        <Route path="/results" element={<Results />} />
        <Route path="/history" element={<History />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
