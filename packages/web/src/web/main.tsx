// Entry point referenced by index.html — composition only, real bootstrap
// lives in __main.tsx (template-managed).
//
// A returning managed sign-in redirect is completed in components/provider.tsx
// (AuthRedirectGate) before routes render, since __main.tsx mounts synchronously
// on import and cannot be edited to await anything first.
import "./__main";
