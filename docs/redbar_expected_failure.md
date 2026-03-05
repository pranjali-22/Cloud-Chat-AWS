# Red-bar expected failure

<!-- Test:

Enforcement point:

Expected failure (why it should fail now):

Next verification step: -->


## Test 1: Enforced Ephemerality (Crypto Shredding)

**Test:** `test_claim_1_keys_shredded_after_48h`

**Enforcement point:**  
DynamoDB Key Deletion Service (the logic that manages encryption key lifecycles).

**Expected failure (why it should fail now):**  
The test simulates a message that is 49 hours old. Currently, the mock system stores encryption keys indefinitely (`encryption_key="raw_secret_key_123"`). The test fails because it successfully retrieves a key that should have been destroyed, triggering the assertion: *Crypto Shredding Failed. Key exists.*

**Next verification step:**  
Implement the expiration logic in `get_encryption_key` (or a background cleanup job). The function must return `None` if `(now - created_at) > 48 hours`.

---

## Test 2: Verifiable Forgetting (Deletion Receipts)

**Test:** `test_claim_2_deletion_receipt_has_signature`

**Enforcement point:**  
Deletion Receipt Microservice (the logic responsible for generating proof of deletion).

**Expected failure (why it should fail now):**  
The test requests a receipt for a deleted message. Currently, the mock system returns a receipt object where `"signature": None`. The test fails because it expects a cryptographic signature string to be present to prove authenticity.

**Next verification step:**  
Update `generate_deletion_receipt` to include a digital signature (for example, a hash of the message ID signed by the system's private key) in the response dictionary.

---

## Test 3: Zero Residual Data (Metadata Purge)

**Test:** `test_claim_3_metadata_purged_after_7_days`

**Enforcement point:**  
DynamoDB TTL (Time To Live) and CloudWatch Log Retention Policies.

**Expected failure (why it should fail now):**  
The test simulates logs created 8 days ago. Currently, the mock system's `get_logs` function returns all history without filtering. The test fails because it finds log entries that exist beyond the 7-day retention window.

**Next verification step:**  
Implement a filter in `get_logs` (simulating DynamoDB TTL) that excludes or deletes any `LogEntry` where the timestamp is older than 7 days.

---

## Test 4: Honest Failure Handling (Fail-Closed)

**Test:** `test_claim_4_fail_closed_on_freshness_check_failure`

**Enforcement point:**  
API Authorization Middleware (the gatekeeper logic that checks if data is safe to serve).

**Expected failure (why it should fail now):**  
The test simulates a crash in the "Freshness Check" service. Currently, the mock system defaults to **Fail-Open**—meaning if it cannot verify the time, it returns the message content anyway to ensure availability. The test fails because it receives sensitive content when the security check was offline.

**Next verification step:**  
Change the logic in `get_message_content` to **Fail-Closed**. If `freshness_service_online` is `False`, the function must return `None` or raise an error, blocking access.

---

## Test 5: Anonymized Safety (IP Hashing)

**Test:** `test_claim_5_raw_ip_not_stored`

**Enforcement point:**  
Ingest Lambda (the input processing logic).

**Expected failure (why it should fail now):**  
The test sends a message from a specific IP (`203.0.113.55`). Currently, the mock system saves the `source_ip` directly into the database record. The test fails because it inspects the database and finds the exact plaintext IP address, violating the anonymity claim.

**Next verification step:**  
Update `ingest_message` to apply a one-way hash (for example, SHA-256) to the IP address before saving it. The stored value should be a hash string, not the raw IP.