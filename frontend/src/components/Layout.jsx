import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Sprout, Search, Trophy, Heart, User, Plus, LogOut, Mail, Info } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/button";
import Avatar from "./Avatar";
import ThemeToggle from "./ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const nav = [
  { to: "/feed", label: "Seeds", icon: Sprout, testid: "nav-feed" },
  { to: "/requests", label: "Requests", icon: Search, testid: "nav-requests" },
  { to: "/leaderboard", label: "Top 10", icon: Trophy, testid: "nav-leaderboard" },
  { to: "/donate", label: "Donate", icon: Heart, testid: "nav-donate" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F9F6F0] text-[#1A1C1A] transition-colors duration-300 dark:bg-background dark:text-foreground">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-[#E1D8CD] bg-[#F9F6F0]/90 backdrop-blur-xl dark:border-border dark:bg-background/90">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2" data-testid="brand-home">
            <div className="w-9 h-9 rounded-full bg-[#1E3F20] text-[#F9F6F0] flex items-center justify-center dark:bg-primary dark:text-primary-foreground">
              <Sprout size={18} strokeWidth={2.2} />
            </div>
            <div className="font-heading text-2xl font-semibold tracking-tight text-[#1E3F20] dark:text-foreground">
              ShareSeed
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                data-testid={n.testid}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    isActive
                      ? "bg-[#1E3F20] text-[#F9F6F0]"
                      : "text-[#3A5A40] hover:bg-[#F2EBE3]"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <NavLink
              to="/about"
              data-testid="nav-about"
              className={({ isActive }) =>
                `px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  isActive ? "bg-[#1E3F20] text-[#F9F6F0]" : "text-[#3A5A40] hover:bg-[#F2EBE3]"
                }`
              }
            >
              About
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <>
                <Button
                  onClick={() => navigate("/create/listing")}
                  data-testid="header-share-btn"
                  className="hidden sm:inline-flex rounded-full bg-[#C05A3C] hover:bg-[#A24C31] text-[#F9F6F0] gap-2"
                >
                  <Plus size={16} /> Share Seed
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      data-testid="user-menu-trigger"
                      className="rounded-full ring-2 ring-transparent hover:ring-[#3A5A40] transition-all"
                    >
                      <Avatar user={user} size={40} testId="header-avatar" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-[#F9F6F0] border-[#E1D8CD] dark:border-border dark:bg-card">
                    <DropdownMenuLabel className="font-heading">
                      {user.name || "Seed Keeper"}
                      <div className="text-xs text-[#5C665C] font-normal font-sans">{user.mobile}</div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate("/profile")} data-testid="menu-profile">
                      <User className="mr-2" size={14} /> My Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/inbox")} data-testid="menu-inbox">
                      <Mail className="mr-2" size={14} /> Inbox
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/create/request")} data-testid="menu-create-request">
                      <Search className="mr-2" size={14} /> Request a Seed
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate("/about")}>
                      <Info className="mr-2" size={14} /> About
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={logout} data-testid="menu-logout" className="text-[#C05A3C]">
                      <LogOut className="mr-2" size={14} /> Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Button
                onClick={() => navigate("/auth")}
                data-testid="header-signin"
                className="rounded-full bg-[#1E3F20] hover:bg-[#12291a] text-[#F9F6F0]"
              >
                Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pb-24 md:pb-10">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#E1D8CD] bg-[#F9F6F0]/90 backdrop-blur-xl dark:border-border dark:bg-background/90">
        <div className="flex items-center justify-around h-16">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={`bottom-${n.testid}`}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-all ${
                  isActive ? "text-[#C05A3C] scale-105" : "text-[#3A5A40]"
                }`
              }
            >
              <n.icon size={20} strokeWidth={2} />
              <span className="text-[10px] font-medium tracking-wide">{n.label}</span>
            </NavLink>
          ))}
          <button
            onClick={() => navigate(user ? "/create/listing" : "/auth")}
            data-testid="bottom-nav-share"
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[#3A5A40]"
          >
            <div className="w-8 h-8 rounded-full bg-[#C05A3C] text-[#F9F6F0] flex items-center justify-center">
              <Plus size={18} strokeWidth={2.4} />
            </div>
            <span className="text-[10px] font-medium">Share</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
