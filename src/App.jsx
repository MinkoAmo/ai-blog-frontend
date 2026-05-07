import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
import Register from "./components/Register";
import Home from "./components/Home";
import Profile from "./components/Profile";
import BlogPost from "./components/BlogPost";
import Admin from "./components/Admin";
import Blogs from "./components/Blogs";
import Bookmarks from "./components/Bookmarks";
import AuthorProfile from "./components/AuthorProfile";
import Forums from "./components/Forums";
import ForumThreadDetail from "./components/ForumThreadDetail";
import TagDetail from "./components/TagDetail";
import Write from "./components/Write";
import Drafts from "./components/Drafts";
import OAuthCallback from "./components/OAuthCallback";
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import { ServerStatusProvider } from "./context/ServerStatusContext";
import ServerDownNotification from "./components/ServerDownNotification";

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <ServerStatusProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/login/oauth2/callback" element={<OAuthCallback />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/blog/:id" element={<BlogPost />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/blogs" element={<Blogs />} />
                <Route path="/bookmarks" element={<Bookmarks />} />
                <Route path="/author/:username" element={<AuthorProfile />} />
                <Route path="/forums" element={<Forums />} />
                <Route path="/forums/:id" element={<ForumThreadDetail />} />
                <Route path="/tags/:slug" element={<TagDetail />} />
                <Route path="/write" element={<Write />} />
                <Route path="/drafts" element={<Drafts />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
            <ServerDownNotification />
          </ServerStatusProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
