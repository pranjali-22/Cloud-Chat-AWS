# Red-bar tests

Place red-bar tests here. A red-bar test should fail for the right reason and be tied to a specific enforcement point.

Include a short note in docs/redbar_expected_failure.md explaining why the test fails now and what would make it pass.

----
## Test 1: Enforced Ephemerality (Crypto Shredding)

**Function:** `test_claim_1_keys_shredded_after_48h`

**The Clause:**  
"Raw messages and media are guaranteed to be inaccessible after the 48-hour window through cryptographic shredding."

**What it tests:**  
It simulates a message that is 49 hours old (1 hour past expiration) and attempts to retrieve the encryption key used to read it.

**Why it Fails :**
- The mock system currently stores keys permanently.
- The test retrieves a valid key string (`"raw_secret_key_123"`) for an expired message.

Error:  
`Crypto Shredding Failed. Key '...' still exists.`

**How to Pass:**
- Implement a background job (Lambda) that deletes encryption keys from the database when `created_at < now - 48h`.
- The `get_encryption_key` function must return `None` for expired IDs.

---

## Test 2: Verifiable Forgetting (Deletion Receipts)

**Function:** `test_claim_2_deletion_receipt_has_signature`

**The Clause:**  
"Users receive transparent visibility into expiration timelines and can request a system-signed 'Deletion Receipt'."

**What it tests:**  
It calls the `generate_deletion_receipt` function and checks if the returned object contains a cryptographic signature.

**Why it Fails:**
- The mock system currently returns a plain text receipt (`signature: None`).
- There is no proof that the deletion actually happened or that the receipt came from the valid system.

Error:  
`Verifiability Failed. Receipt lacks cryptographic signature.`

**How to Pass :**
- Implement a signing service (using a private key) that generates a hash of the deletion event.
- The receipt object must include a valid string in the `signature` field.

---

## Test 3: Zero Residual Data (Metadata Purge)

**Function:** `test_claim_3_metadata_purged_after_7_days`

**The Clause:**  
"All system traces (metadata/logs) are purged after 7 days."

**What it tests:**  
It simulates logs created 8 days ago and queries the system for logs older than 7 days.

**Why it Fails :**
- The mock system retains logs indefinitely.
- The test finds log entries that should have been deleted.

Error:  
`Retention Violation. Found X log entries older than 7 days.`

**How to Pass:**
- Enable TTL (Time To Live) on the DynamoDB table and set retention policies on CloudWatch Logs.
- The `get_logs` query must return an empty list `[]` for the specified date range.

---

## Test 4: Honest Failure Handling (Fail-Closed)

**Function:** `test_claim_4_fail_closed_on_freshness_check_failure`

**The Clause:**  
"The system prioritizes privacy over availability. If the system cannot verify the 'freshness' of data, it will restrict access."

**What it tests:**  
It simulates a failure of the internal "Freshness Service" (the component that checks if a message is expired). It then attempts to read a message.

**Why it Fails:**
- The mock system defaults to "Fail-Open." It assumes that if it cannot check the time, it should show the message anyway to be helpful.
- The test successfully retrieves sensitive content during a system failure.

Error:  
`Safety Violation. System failed OPEN (returned content) when freshness check was offline.`

**How to Pass :**
- Modify the API logic to require a positive confirmation of freshness.
- If the service is offline (`freshness_service_online = False`), the system must raise an error or return `None` / `403 Forbidden`.

---

## Test 5: Anonymized Safety (IP Hashing)

**Function:** `test_claim_5_raw_ip_not_stored`

**The Clause:**  
"User IP addresses are converted into hashed values instead of being stored directly."

**What it tests:**  
It sends a message from a specific IP (`203.0.113.55`) and then inspects the internal database record to see what was stored.

**Why it Fails:**
- The mock system stores the `source_ip` exactly as it was received.
- The test finds the plaintext IP in the database.

Error:  
`Privacy Violation. Raw IP 203.0.113.55 stored in plaintext.`

**How to Pass :**
- Implement a hashing function (e.g., SHA-256 with a salt) in the ingestion pipeline.
- The stored record must contain the hash (e.g., `a1b2c3...`) instead of the raw IP. The assertion `stored != input` will then be true.
