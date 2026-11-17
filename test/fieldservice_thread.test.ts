import assert from "node:assert/strict";
import { ThreadEvent, followUpNeeded } from "../src/fieldservice_thread.ts";

const photo = ThreadEvent.parse({ event_id: "evt-1", work_order_id: "wo-1", kind: "photo", technician_id: "tech-1", status: "uploaded", photo_id: "photo-1" });
assert.equal(followUpNeeded(photo, 0), true);
assert.equal(followUpNeeded(photo, 1), false);
assert.equal(followUpNeeded({ ...photo, kind: "read" }, 0), false);
console.log("follow-up decision test passed");
