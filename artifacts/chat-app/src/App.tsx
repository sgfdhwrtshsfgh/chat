import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { UserProvider, useUser } from "@/hooks/use-user";
import Login from "@/pages/login";
import Chat from "@/pages/chat";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
    }
  }
});

// A simple component that decides which screen to show based on auth state
function MainRoute() {
  const { username } = useUser();
  return username ? <Chat /> : <Login />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={MainRoute} />
      <Route>
        <div className="flex h-screen w-full items-center justify-center bg-background text-foreground flex-col gap-4">
          <h1 className="text-4xl font-display font-bold">404</h1>
          <p className="text-muted-foreground">Page not found</p>
          <a href="/" className="text-primary hover:underline">Return to Chat</a>
        </div>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
      </UserProvider>
    </QueryClientProvider>
  );
}

export default App;
