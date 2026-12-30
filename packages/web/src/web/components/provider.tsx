import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { SeasonProvider } from "../hooks/use-season";
import { CartProvider } from "../hooks/use-cart";
import { MotionProvider } from "./motion-provider";
import { CenteredLoading } from "./protected-route";
import { authClient } from "../lib/auth";

const queryClient = new QueryClient();

interface ProviderProps {
  children: React.ReactNode;
}

// Completes a returning managed sign-in redirect before the app renders, so useSession()
// is already correct on first paint (matches the pattern in main.tsx for a template where
// __main.tsx — not editable — owns the actual createRoot render).
function AuthRedirectGate({ children }: ProviderProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    authClient.managedAuth.handleRedirect().finally(() => setReady(true));
  }, []);

  if (!ready) return <CenteredLoading />;
  return <>{children}</>;
}

// App-level providers — add theme/context providers here, wrapping children.
// QueryClientProvider must stay (all API calls run through TanStack Query).
export function Provider({ children }: ProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthRedirectGate>
        <SeasonProvider>
          <MotionProvider>
            <CartProvider>{children}</CartProvider>
          </MotionProvider>
        </SeasonProvider>
      </AuthRedirectGate>
    </QueryClientProvider>
  );
}
