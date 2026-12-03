export interface GoogleUserProfile {
  email: string;
  name?: string;
  picture?: string;
  provider: "google" | "local";
}

const KNOWN_GOOGLE_ACCOUNTS_KEY = "lungai-google-accounts";
const PROFILE_KEY = "lungai-user-profile";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
          }) => void;
          prompt: () => void;
          disableAutoSelect: () => void;
        };
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            prompt?: string;
            callback: (response: { access_token?: string; error?: string; error_description?: string }) => void;
          }) => { requestAccessToken: (overrideConfig?: { prompt?: string }) => void };
        };
      };
    };
  }
}

export function getGoogleClientId(): string | undefined {
  const id = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  return typeof id === "string" && id.trim().length > 0 ? id.trim() : undefined;
}

export function loadSavedGoogleAccounts(): GoogleUserProfile[] {
  try {
    const raw = localStorage.getItem(KNOWN_GOOGLE_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as GoogleUserProfile[]) : [];
  } catch {
    return [];
  }
}

export function saveGoogleAccount(profile: GoogleUserProfile): void {
  const normalizedEmail = profile.email.trim().toLowerCase();
  const next: GoogleUserProfile = {
    ...profile,
    email: normalizedEmail,
    provider: "google",
  };
  const existing = loadSavedGoogleAccounts().filter(
    (acc) => acc.email.toLowerCase() !== normalizedEmail
  );
  localStorage.setItem(KNOWN_GOOGLE_ACCOUNTS_KEY, JSON.stringify([next, ...existing].slice(0, 5)));
  localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
}

export function getUserProfile(): GoogleUserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as GoogleUserProfile) : null;
  } catch {
    return null;
  }
}

export function clearGoogleSession(): void {
  localStorage.removeItem(PROFILE_KEY);
  try {
    window.google?.accounts?.id?.disableAutoSelect();
  } catch {
    // Ignore if GIS script is not loaded
  }
}

let gisLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser required"));
  if (window.google?.accounts?.oauth2 || window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (!gisLoadPromise) {
    gisLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gisLoadPromise = null;
        reject(new Error("Failed to load Google Identity Services"));
      };
      document.head.appendChild(script);
    });
  }
  return gisLoadPromise;
}

export function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export async function signInWithGoogleOAuth(clientId: string): Promise<GoogleUserProfile> {
  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error("Google OAuth client unavailable");
  }

  return new Promise((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: "openid email profile",
      prompt: "select_account",
      callback: async (tokenResp) => {
        if (tokenResp.error || !tokenResp.access_token) {
          reject(new Error(tokenResp.error_description || tokenResp.error || "Google sign-in cancelled"));
          return;
        }
        try {
          const userResp = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: { Authorization: `Bearer ${tokenResp.access_token}` },
          });
          if (!userResp.ok) {
            throw new Error("Unable to fetch Google account profile");
          }
          const info = await userResp.json();
          if (!info?.email) {
            throw new Error("Google account did not return an email address");
          }
          const profile: GoogleUserProfile = {
            email: String(info.email).toLowerCase(),
            name: info.name ? String(info.name) : undefined,
            picture: info.picture ? String(info.picture) : undefined,
            provider: "google",
          };
          saveGoogleAccount(profile);
          resolve(profile);
        } catch (err) {
          reject(err);
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: "select_account" });
  });
}

export async function initGoogleOneTap(
  clientId: string,
  onCredential: (profile: GoogleUserProfile) => void
): Promise<void> {
  await loadGoogleIdentityScript();
  const gisId = window.google?.accounts?.id;
  if (!gisId) return;
  gisId.initialize({
    client_id: clientId,
    auto_select: false,
    callback: (response) => {
      if (!response.credential) return;
      const payload = decodeJwtPayload(response.credential);
      if (payload?.email) {
        const profile: GoogleUserProfile = {
          email: String(payload.email).toLowerCase(),
          name: payload.name ? String(payload.name) : undefined,
          picture: payload.picture ? String(payload.picture) : undefined,
          provider: "google",
        };
        saveGoogleAccount(profile);
        onCredential(profile);
      }
    },
  });
  gisId.prompt();
}
