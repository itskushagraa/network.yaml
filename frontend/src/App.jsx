import { Navigate, Route, BrowserRouter as Router, Routes } from "react-router-dom";
import Shell from "./components/layout/Shell.jsx";
import CheckinPage from "./pages/CheckinPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import NetworkPage from "./pages/NetworkPage.jsx";
import NewEventPage from "./pages/NewEventPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import SearchPage from "./pages/SearchPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import "./styles.css";

export default function App() {
  return (
    <Router>
      <Shell>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/network" element={<NetworkPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/profile/:userId" element={<ProfilePage />} />
          <Route path="/checkin/:eventId" element={<CheckinPage />} />
          <Route path="/events/new" element={<NewEventPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </Router>
  );
}
