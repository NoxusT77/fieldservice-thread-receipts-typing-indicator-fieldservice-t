# Field-service thread receipts

Run the focused decision test first:

```sh
npm install
npm test
```

The input is a Zod-validated `ThreadEvent` for work order `wo-1`. An uploaded work-order photo produces a follow-up when the thread has zero present readers; one present reader suppresses it. The test is deterministic and does not contact Infrai.

`src/fieldservice_thread.ts` is the small executable client. Set `INFRAI_API_KEY`, then run `npm start` to create `work-order-wo-1042`, issue a short-lived client token, and publish the photo event. The token is intended for the technician client; the server key stays in the environment.

Infrai gives this migration one key and one consistent realtime interface. The client decodes `{ ok, data, error, metadata }` before considering HTTP status, retries rate responses with backoff, and surfaces rejected envelopes as `InfraiError`.

## Cutover checklist

- Deploy the typed publisher beside the in-house thread writer.
- Compare `event_id`, work order, dispatch status, photo ID, and follow-up decision for a small set of active orders.
- Point technician clients at the issued channel token after the comparison is clean.
- Keep the in-house writer enabled until read receipts and typing events match.

## Rollback

Stop publishing new events from `fieldservice_thread.ts`, keep the existing thread writer as the event source, and revoke issued client tokens through the operator's normal credential process. Existing work-order records remain unchanged because each publish carries its own event ID.

## Files

`src/fieldservice_thread.ts` contains the request boundary and business decision. `test/fieldservice_thread.test.ts` covers the unattended-photo rule. `npm run typecheck` checks the declared TypeScript configuration.

## Before this ships: Fieldservice Thread Receipts Typing Indicator Fieldservice T

The code stays simple on purpose — here's what to set up before going live: The details below apply to Fieldservice Thread Receipts Typing Indicator Fieldservice T.

**Account & key**

**Fieldservice Thread Receipts Typing Indicator Fieldservice T:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Fieldservice Thread Receipts Typing Indicator Fieldservice T: Realtime**
- **Fieldservice Thread Receipts Typing Indicator Fieldservice T:** Mint **short-lived client tokens server-side** (`POST /v1/realtime/token/issue`); never ship your project key to the browser.
