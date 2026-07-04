import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Feed from "./pages/Feed";
import Requests from "./pages/Requests";
import CreateListing from "./pages/CreateListing";
import CreateRequest from "./pages/CreateRequest";
import ListingDetail from "./pages/ListingDetail";
import RequestDetail from "./pages/RequestDetail";
import Profile from "./pages/Profile";
import UserProfile from "./pages/UserProfile";
import Leaderboard from "./pages/Leaderboard";
import Donate from "./pages/Donate";
import About from "./pages/About";
import Inbox from "./pages/Inbox";
import "./App.css";

function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-[#5C665C]">Loading…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  return <Outlet />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-center" richColors />
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/feed" element={<Feed />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/listings/:id" element={<ListingDetail />} />
            <Route path="/requests/:id" element={<RequestDetail />} />
            <Route path="/users/:id" element={<UserProfile />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/donate" element={<Donate />} />
            <Route path="/about" element={<About />} />
            <Route element={<RequireAuth />}>
              <Route path="/create/listing" element={<CreateListing />} />
              <Route path="/create/request" element={<CreateRequest />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/inbox" element={<Inbox />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
