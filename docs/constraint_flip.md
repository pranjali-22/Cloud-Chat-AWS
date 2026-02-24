# Constraint flip reflection


Truth (what you think is correct + why)

Cryptographic deletion (crypto-shredding) is the only way to guarantee true deletion in the cloud. When we delete a file from cloud storage like AWS S3 or Google Cloud, the file is often not removed right away. It is only marked as deleted. The real data may still exist on disks, backups, or replicas for hours or even days. Because of this, the only way to honestly say a file is gone exactly after 48 hours is to delete the encryption key.

If the key is destroyed then the file cannot be opened and it cannot be recovered even from backups. So even if the data still exists somewhere, it is impossible to read.

---

Indeterminacy (what you are unsure about + what evidence would reduce uncertainty)
1. Can the Deletion Receipt truly prove the data is gone?

The system gives a signed receipt saying the key was deleted. But users must trust the system. A dishonest operator could delete the key but secretly keep a copy.

Evidence needed:

The key system should use a Hardware Security Module (HSM) so keys cannot be exported.

Logs should be tamper-proof (for example AWS CloudTrail with validation).

Logs should show if a key was accessed after deletion.

This would prove the key was really destroyed.

2. Are real IP addresses exposed before hashing?

The system hashes IP addresses for privacy. But before hashing, requests pass through API Gateway or a load balancer.These services might store raw IP addresses in access logs.

Evidence needed:

Check API Gateway logging settings.

Ensure access logs do not store raw IPs.

Verify log retention and deletion policies.

This confirms privacy claims are not bypassed.

----

Falsity (what you realized was wrong + how you changed)
1. Thinking “404 Not Found” means the file is deleted

At first, I thought if the app returns 404, the file is gone. Because of deletion delay, the file may still exist in storage but be blocked by the app.

Change:

Instead of checking if the file exists, the test now checks:

whether the encryption key was deleted

whether the file can still be decrypted

If the key is gone, the file is effectively deleted.

2. Treating content and metadata deletion as the same. At first, I thought everything is deleted at once. Content is deleted after 48 hours. Metadata stays for 7 days for debugging and safety.

If we test deletion at 49 hours, metadata should still exist.

Change:

Testing now happens in two steps:

After 48 hours: content is unreadable, metadata still exists

After 7 days: metadata is removed completely


-----


### Response to Peer Review

I reviewed the feedback and updated both the **constraints** and the **Clause → Control → Test (CCT)** to address the concerns.

**What I kept and strengthened**
- Maintained the privacy-by-design goals: ephemerality, verifiable deletion, safe failure, and anonymization.
- Kept clear enforcement points (API Gateway/Lambda, KMS, DynamoDB, S3) to connect claims to implementation and evidence.

**Changes made based on the review**

1. **Clarified retention and metadata scope**
   - Defined metadata as non-identifying system data only.
   - Ensured no user IDs, filenames, or direct identifiers are stored.
   - Confirmed metadata is removed after 7 days via TTL.

2. **Expanded anonymization scope**
   - Clarified that anonymization applies to **all identifiers**, not just IP addresses.
   - Logs and storage avoid raw personal identifiers (IPs, filenames, user IDs).

3. **Improved Claim 1 (Enforced Ephemerality)**
   - Split into two independent guarantees:
     - **Access control:** expired content returns 404.
     - **Cryptographic deletion:** encryption keys are destroyed after 48 hours.
   - Created separate tests to verify each guarantee independently.

These changes improve clarity, reduce ambiguity, and ensure the privacy guarantees are verifiable and aligned with system constraints.