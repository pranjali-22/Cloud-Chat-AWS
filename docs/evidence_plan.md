# Evidence plan

Describe what you plan to prove, where the evidence will live, and how you will collect it.

<!-- Claim:
Evidence artifact(s):
Command or procedure:
Success criteria: -->

## Claim 1 — Enforced Ephemerality
Raw messages and media are guaranteed to be inaccessible after the 48-hour window through application-layer blocking and cryptographic shredding.

### Evidence artifact(s)
- evidence/retention/expiry-test-matrix.md (Table of upload times vs. access results)  
- evidence/retention/http-access-logs.txt (Curl output showing 200 OK at 47h and 404 Not Found at 49h)  
- evidence/retention/key-deletion-audit.json (DynamoDB snapshot showing the encryption key is null/deleted after 48h)

### Command or procedure
1. Upload a test file and message; record the message_id and timestamp.  
2. At hour 47, perform a GET request:
   - `curl -i https://api.ghostchat.io/m/<message_id> ` 
   - Verify content is returned.  
3. At hour 49, perform the same GET request:
   - `curl -i https://api.ghostchat.io/m/<message_id>  `
   - Verify the application returns a 404.  
4. Query the DynamoDB Metadata table for the specific message_id and verify that the encryption_key attribute has been removed or the record is marked as "shredded."

### Success criteria
- System returns 200 OK before 48 hours.  
- System returns 404 Not Found after 48 hours.  
- The unique encryption key is confirmed deleted from the database, rendering the S3 data unreadable.  


---

## Claim 2 — Verifiable Forgetting
Users receive transparent visibility into expiration timelines and can request a system-signed "Deletion Receipt" to verify the destruction of content keys.

### Evidence artifact(s)
- evidence/transparency/metadata-response.json (API response showing the expires_at field)  
- evidence/transparency/deletion-receipt.jwt (A system-signed token confirming key destruction)  
- evidence/transparency/receipt-verification-log.txt (Output of a script verifying the receipt signature)

### Command or procedure
1. Request message metadata:
   - `curl https://api.ghostchat.io/metadata/<message_id>  `
2. Inspect the JSON for a clear expires_at ISO timestamp.  
3. After the 48-hour window, call the /receipt/<message_id> endpoint.  
4. Take the resulting Deletion Receipt and run it through a verification script that checks the platform's public key signature.

### Success criteria
- Metadata clearly communicates the exact second of expiration to the user.  
- The Deletion Receipt is cryptographically signed by the GhostChat system.  
- The receipt explicitly references the message_id and the timestamp of key destruction.  


---

## Claim 3 — Zero Residual Data
GhostChat does not store conversation transcripts, behavioral profiles, or summaries. All system traces are purged after 7 days.

### Evidence artifact(s)
- evidence/privacy/db-schema-audit.json (Export of DynamoDB table structure showing no "body" or "transcript" fields)  
- evidence/privacy/ttl-policy-config.png (Screenshot of DynamoDB TTL settings set to 7 days)  
- evidence/privacy/empty-query-results.txt (Log showing zero records found for a message ID 8 days after creation)

### Command or procedure
1. Export the DynamoDB attribute list to prove that only metadata (timestamps, hashes) is stored, not message content.  
2. Identify a message created on Day 1.  
3. On Day 8, attempt to query the database and S3 logs for any reference to that message_id.  
4. Review CloudWatch log retention settings to ensure they are capped at 7 days.

### Success criteria
- No plaintext message content is found in any database or log.  
- All metadata records are automatically deleted by the system's TTL (Time To Live) policy after 7 days.  
- Searching for an 8-day-old ID returns zero results across the entire stack.  


---

## Claim 4 — Honest Failure Handling
The system prioritizes privacy over availability. If the system cannot verify "freshness," it will restrict access.

### Evidence artifact(s)
- evidence/reliability/fail-closed-test.txt (Logs showing a 403/500 error when the database is unreachable)  
- evidence/reliability/mock-timeout-transcript.json (Test output where the timestamp check is manually delayed/broken)

### Command or procedure
1. Simulate a "Database Timeout" by temporarily blocking the API's connection to the Metadata table.  
2. Attempt to download a file that is currently valid (less than 48 hours old).  
3. Observe the system response.  
4. Repeat the test with a corrupted timestamp that the system cannot parse.

### Success criteria
- The system returns an error (e.g., 500 Internal Server Error or 403 Forbidden) instead of serving the file.  
- The file is never delivered unless the system can positively confirm it is within the 48-hour window.  


---

## Claim 5 — Anonymized Safety
Abuse prevention is performed using one-way hashes, ensuring no plaintext PII or identifiable media is stored.

### Evidence artifact(s)
- evidence/safety/hashed-ip-logs.json (Sample logs showing user_identity: "a3f1...8b2e" instead of raw IPs)  
- evidence/safety/blocklist-rejection.txt (Curl transcript showing a 403 rejection for a known prohibited file hash)  
- evidence/safety/salt-rotation-proof.md (Log showing the hash for the same IP changes after the 24-hour salt rotation)

### Command or procedure
1. Attempt to upload a file whose hash is on the "Prohibited Content" blocklist.  
2. Inspect the system logs for rate limiting and verify that the user's IP address is stored as a 64-character hash.  
3. Record the hash of a test IP, wait for the 24-hour salt rotation, and verify the hash for the same IP has changed.

### Success criteria
- Prohibited files are blocked at the gateway based on hash, not visual inspection.  
- No raw IP addresses are found in the database or logs.  
- Salt rotation successfully prevents long-term tracking of the same hashed identity.
---