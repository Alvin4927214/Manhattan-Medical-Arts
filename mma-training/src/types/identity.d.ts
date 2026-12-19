declare module "../../cursor/identity.js" {
  export function getIdentity(request: unknown): Promise<{
    verified: boolean;
    reason?: string;
    stage?: string;
    name?: string;
    email?: string;
    sub?: string;
    kind?: string;
    simulated?: boolean;
  }>;
}
