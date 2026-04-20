import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, useState, useRef } from "react";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import UserPanel from "@/pages/UserPanel";
import AdminPanel from "@/pages/AdminPanel";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

export type User = {
  email: string;
  role: "admin" | "user";
  uid?: string;
  username?: string;
};

function AuthGuard() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [, navigate] = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("tcp_token");
    if (!token) {
      setLoading(false);
      return;
    }
    fetch("/tcp-api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setUser(data.user);
        else localStorage.removeItem("tcp_token");
      })
      .catch(() => localStorage.removeItem("tcp_token"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-red-500 text-xl animate-pulse font-mono">
          ⚡ LOADING...
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/login">
        <LoginPage setUser={setUser} />
      </Route>
      <Route path="/signup">
        <SignupPage />
      </Route>
      <Route path="/panel">
        {user ? (
          user.role === "admin" ? (
            <AdminPanel user={user} setUser={setUser} />
          ) : (
            <UserPanel user={user} setUser={setUser} />
          )
        ) : (
          <LoginPage setUser={setUser} />
        )}
      </Route>
      <Route path="/">
        {user ? (
          user.role === "admin" ? (
            <AdminPanel user={user} setUser={setUser} />
          ) : (
            <UserPanel user={user} setUser={setUser} />
          )
        ) : (
          <LoginPage setUser={setUser} />
        )}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthGuard />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
