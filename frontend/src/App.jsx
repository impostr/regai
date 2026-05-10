import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AnonymisePage from './pages/AnonymisePage';
import SummarisePage from './pages/SummarisePage';
import CompletenessPage from './pages/CompletenessPage';
import ClassifyPage from './pages/ClassifyPage';
import InspectPage from './pages/InspectPage';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/"             element={<Dashboard />} />
          <Route path="/anonymise"    element={<AnonymisePage />} />
          <Route path="/summarise"    element={<SummarisePage />} />
          <Route path="/completeness" element={<CompletenessPage />} />
          <Route path="/classify"     element={<ClassifyPage />} />
          <Route path="/inspect"      element={<InspectPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
