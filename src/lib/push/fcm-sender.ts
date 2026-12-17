import crypto from "node:crypto";

export interface FirebaseServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

export function getFirebaseServiceAccount(): FirebaseServiceAccount | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith("{")
        ? rawJson
        : Buffer.from(rawJson, "base64").toString("utf8");
      const parsed = JSON.parse(decoded) as Partial<FirebaseServiceAccount>;
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          project_id: parsed.project_id,
          client_email: parsed.client_email,
          private_key: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch {
      // fall through to individual env vars
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey.replace(/\\n/g, "\n"),
    };
  }

  return null;
}

export function isFcmConfigured(): boolean {
  return getFirebaseServiceAccount() !== null;
}

function base64Url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getAccessToken(account: FirebaseServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt > now + 120) {
    return cachedToken.accessToken;
  }

  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  signer.end();
  const signature = base64Url(signer.sign(account.private_key));
  const assertion = `${header}.${payload}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
    error?: string;
  };

  if (!res.ok || !data.access_token) {
    throw new Error(
      `Firebase OAuth failed: ${data.error_description || data.error || res.status}`
    );
  }

  cachedToken = {
    accessToken: data.access_token,
    expiresAt: now + (data.expires_in || 3600),
  };
  return data.access_token;
}

export interface PushDispatchResult {
  sent: number;
  failed: number;
  invalidTokens: string[];
  errorMessage?: string;
}

/**
 * Sends a high-priority native push notification with sound & vibration
 * to a list of FCM device tokens via Firebase Cloud Messaging HTTP v1 API.
 */
export async function sendFcmMulticast(params: {
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<PushDispatchResult> {
  const uniqueTokens = Array.from(
    new Set(params.tokens.map((t) => t.trim()).filter(Boolean))
  );

  if (uniqueTokens.length === 0) {
    return {
      sent: 0,
      failed: 0,
      invalidTokens: [],
      errorMessage: "No active registered devices matched this target group.",
    };
  }

  const account = getFirebaseServiceAccount();
  if (!account) {
    return {
      sent: 0,
      failed: uniqueTokens.length,
      invalidTokens: [],
      errorMessage:
        "FIREBASE_SERVICE_ACCOUNT_JSON is not configured on the server yet.",
    };
  }

  const accessToken = await getAccessToken(account);
  const endpoint = `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`;

  let sent = 0;
  let failed = 0;
  const invalidTokens: string[] = [];
  let lastError: string | undefined;

  // Send in small concurrent batches of 15 to stay fast & within limits
  const batchSize = 15;
  for (let i = 0; i < uniqueTokens.length; i += batchSize) {
    const batch = uniqueTokens.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (token) => {
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: {
                token,
                notification: {
                  title: params.title,
                  body: params.body,
                },
                data: {
                  title: params.title,
                  body: params.body,
                  ...(params.data || {}),
                },
                android: {
                  priority: "HIGH",
                  notification: {
                    channel_id: "cart2class_alerts",
                    sound: "default",
                    default_vibrate_timings: true,
                    visibility: "PUBLIC",
                    notification_priority: "PRIORITY_MAX",
                  },
                },
                apns: {
                  headers: {
                    "apns-priority": "10",
                    "apns-push-type": "alert",
                  },
                  payload: {
                    aps: {
                      alert: {
                        title: params.title,
                        body: params.body,
                      },
                      sound: "default",
                      badge: 1,
                      "interruption-level": "time-sensitive",
                    },
                  },
                },
              },
            }),
            cache: "no-store",
          });

          if (res.ok) {
            sent += 1;
            return;
          }

          failed += 1;
          const errBody = (await res.json().catch(() => ({}))) as {
            error?: {
              message?: string;
              details?: Array<{ errorCode?: string }>;
            };
          };
          const fcmCode = errBody.error?.details?.[0]?.errorCode;
          if (
            fcmCode === "UNREGISTERED" ||
            fcmCode === "INVALID_ARGUMENT" ||
            res.status === 404
          ) {
            invalidTokens.push(token);
          }
          lastError = errBody.error?.message || `FCM HTTP ${res.status}`;
        } catch (e) {
          failed += 1;
          lastError = e instanceof Error ? e.message : "Network error";
        }
      })
    );
  }

  return {
    sent,
    failed,
    invalidTokens,
    errorMessage: failed > 0 && sent === 0 ? lastError : undefined,
  };
}
