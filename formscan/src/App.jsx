import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './lib/store';
import AppLayout from './components/AppLayout';
import { Login, Signup, ForgotPassword } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Scan from './pages/Scan';
import Upload from './pages/Upload';
import Processing from './pages/Processing';
import Review from './pages/Review';
import Editor from './pages/Editor';
import Responses from './pages/Responses';
import ResponseDetail from './pages/ResponseDetail';
import PdfPreview from './pages/PdfPreview';
import Respondent from './pages/Respondent';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

function RequireAuth({ children }) {
  const { state } = useStore();
  const location = useLocation();
  if (!state.session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function PublicOnly({ children }) {
  const { state } = useStore();
  if (state.session) return <Navigate to="/forms" replace />;
  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
        <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />

        {/* Public respondent route — no login */}
        <Route path="/f/:shareId" element={<Respondent />} />

        {/* Full-screen, mobile-first capture flow */}
        <Route path="/forms/new/scan" element={<RequireAuth><Scan /></RequireAuth>} />
        <Route path="/forms/new/processing" element={<RequireAuth><Processing /></RequireAuth>} />

        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="/" element={<Navigate to="/forms" replace />} />
          <Route path="/forms" element={<Dashboard />} />
          <Route path="/forms/new/upload" element={<Upload />} />
          <Route path="/forms/:id/review" element={<Review />} />
          <Route path="/forms/:id/edit" element={<Editor />} />
          <Route path="/forms/:id/responses" element={<Responses />} />
          <Route path="/forms/:id/responses/:rid" element={<ResponseDetail />} />
          <Route path="/forms/:id/responses/:rid/pdf" element={<PdfPreview />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
