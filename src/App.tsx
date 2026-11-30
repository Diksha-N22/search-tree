import { Component, useEffect, useState, type ReactNode } from "react";
import { LabProvider } from "./lib/store";
import { parseHash, type Route } from "./lib/routes";
import { Sidebar, MobileBar } from "./components/Sidebar";
import { Dashboard } from "./pages/Dashboard";
import { AlgorithmPage } from "./pages/AlgorithmPage";
import { ComparePage } from "./pages/ComparePage";
import { GraphEditorPage } from "./pages/GraphEditorPage";
import { LearnPage } from "./pages/LearnPage";
import { GuidePage } from "./pages/GuidePage";
import { EmptyState, buttonClass } from "./components/ui";
import { Icon } from "./components/icons";

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-paper p-8">
          <div className="max-w-md rounded-xl border border-line bg-surface p-8 text-center shadow-card">
            <h1 className="font-display text-2xl text-ink">Something went wrong</h1>
            <p className="mt-2 text-sm text-muted">{this.state.error.message}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button type="button" className={buttonClass("primary")} onClick={() => window.location.reload()}>
                Reload page
              </button>
              <button
                type="button"
                className={buttonClass("secondary")}
                onClick={() => {
                  try {
                    localStorage.removeItem("searchlab.v1");
                  } catch {
                    /* ignore */
                  }
                  window.location.hash = "#/";
                  window.location.reload();
                }}
              >
                Reset saved data
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case "home":
      return <Dashboard />;
    case "algo":
      return <AlgorithmPage key={route.id} id={route.id} />;
    case "compare":
      return <ComparePage />;
    case "graph":
      return <GraphEditorPage />;
    case "learn":
      return <LearnPage key={route.id ?? "learn"} id={route.id} />;
    case "guide":
      return <GuidePage />;
    default:
      return (
        <EmptyState
          icon={<Icon.Help />}
          title="Page not found"
          description="That link does not point to a page in the lab."
          action={
            <a href="#/" className={buttonClass("primary")}>
              Back to dashboard
            </a>
          }
        />
      );
  }
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(window.location.hash));
      setMenuOpen(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <ErrorBoundary>
      <LabProvider>
        <div className="min-h-screen lg:flex">
          <Sidebar route={route} open={menuOpen} onClose={() => setMenuOpen(false)} />
          <div className="min-w-0 flex-1">
            <MobileBar onMenu={() => setMenuOpen(true)} />
            <main className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
              <Page route={route} />
            </main>
            <footer className="px-4 py-6 text-center text-xs text-muted sm:px-6">
              SearchLab · AI Search Algorithm Learning &amp; Performance Comparison System · BFS · DFS · UCS · DLS · IDDFS · Bidirectional · Greedy · A*
            </footer>
          </div>
        </div>
      </LabProvider>
    </ErrorBoundary>
  );
}
