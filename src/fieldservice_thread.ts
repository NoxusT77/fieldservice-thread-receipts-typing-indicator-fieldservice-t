import { z } from "zod";

const BASE_URL = "https://api.infrai.cc";
const API_KEY = process.env.INFRAI_API_KEY;
const PUBLISH_CAPABILITY = "realtime.publish";

export const ThreadEvent = z.object({
  event_id: z.string().min(1),
  work_order_id: z.string().min(1),
  kind: z.enum(["typing", "read", "photo", "dispatch", "follow_up"]),
  technician_id: z.string().min(1),
  status: z.string().min(1),
  photo_id: z.string().optional(),
  note: z.string().optional()
});
export type ThreadEvent = z.infer<typeof ThreadEvent>;

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request<T>(path: string, method: "POST" | "GET", body?: Record<string, unknown>): Promise<T> {
  if (!API_KEY) throw new Error("INFRAI_API_KEY is required");
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    });
    const envelope = await response.json() as Envelope<T>;
    if (envelope.ok) return envelope.data as T;
    if (response.status === 429 && attempt < 2) {
      const retryAfter = Number(response.headers.get("retry-after"));
      const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      continue;
    }
    const error = envelope.error ?? {};
    throw new InfraiError(error.code ?? "REQUEST_REJECTED", error.message ?? "Request rejected", response.status);
  }
  throw new Error("Request retry budget exhausted");
}

export async function publishThreadEvent(event: ThreadEvent): Promise<unknown> {
  const checked = ThreadEvent.parse(event);
  return request("/v1/realtime/publish", "POST", {
    channel: `work-order-${checked.work_order_id}`,
    event: checked.kind,
    data: checked,
    account_id: checked.technician_id
  });
}

export async function getThreadPresence(workOrderId: string): Promise<{ count: number }> {
  const result = await request<unknown>(`/v1/realtime/presence/get/work-order-${workOrderId}`, "GET");
  if (typeof result === "object" && result !== null && "count" in result && typeof result.count === "number") return { count: result.count };
  return { count: 0 };
}

export async function openWorkOrderThread(workOrderId: string, technicianId: string): Promise<unknown> {
  const channel = `work-order-${workOrderId}`;
  await request("/v1/realtime/channel/create", "POST", { channel, type: "private" });
  return request("/v1/realtime/token/issue", "POST", {
    client_id: technicianId,
    channels: [channel],
    capabilities: ["publish", "subscribe"],
    ttl_seconds: 900
  });
}

export function followUpNeeded(event: ThreadEvent, presenceCount: number): boolean {
  return event.kind === "photo" && event.status === "uploaded" && presenceCount === 0;
}

export async function runExample(): Promise<void> {
  await openWorkOrderThread("wo-1042", "tech-7");
  const photo: ThreadEvent = { event_id: "evt-photo-1042", work_order_id: "wo-1042", kind: "photo", technician_id: "tech-7", status: "uploaded", photo_id: "photo-88", note: "Panel label" };
  await publishThreadEvent(photo);
  const presence = await getThreadPresence(photo.work_order_id);
  console.log({ event_id: photo.event_id, decision: followUpNeeded(photo, presence.count) ? "follow_up" : "receipt_seen" });
}

if (import.meta.url === `file://${process.argv[1]}`) runExample().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
