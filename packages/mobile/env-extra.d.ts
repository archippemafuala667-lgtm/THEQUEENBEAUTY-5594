// Non-template file. Augments NodeJS.ProcessEnv with the additional keys read by
// packages/web/src/api/** — needed here because @template/mobile's typecheck
// transitively compiles those files through the @template/web import.
// Kept separate from __env.d.ts (template-managed) so that file can stay pristine.
declare namespace NodeJS {
  interface ProcessEnv {
    BETTER_AUTH_SECRET?: string;
    APPLICATION_ID?: string;
    VITE_RUNABLE_AUTH_ISSUER?: string;
    DATABASE_URL?: string;
    DATABASE_AUTH_TOKEN?: string;
    S3_ENDPOINT?: string;
    S3_BUCKET?: string;
    S3_ACCESS_KEY_ID?: string;
    S3_SECRET_ACCESS_KEY?: string;
    RESEND_API_KEY?: string;
  }
}
