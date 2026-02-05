# Ethics ledger v1

Use this ledger to record ethical concerns, affected parties, and mitigations.

<!-- | Date | Decision | Impacted parties | Risk | Mitigation |
| --- | --- | --- | --- | --- |
| ... | ... | ... | ... | ... | -->

Date | Decision | Impacted parties | Risk | Mitigation
------|----------|-----------------|------|------------
2026-02-05 | Cryptographic Deletion: Encrypt all content and delete the unique keys after 48 hours. | Users; Cloud Providers | Data Persistence: Cloud providers may not immediately remove deleted data from storage or backups. | Mitigation: When the encryption key is deleted, the stored data cannot be read or recovered, even if it still physically exists in storage.
2026-02-05 | Application-Level Blocking: Implement a "Freshness Check" before serving any content. | Users | Deletion Latency: Users might still be able to access expired content if backend deletion is delayed. | Mitigation: The system checks if the message has passed the 48-hour limit. If it has, the system returns a 404 Not Found error, even if the file still exists.
2026-02-05 | IP Address Protection: Convert IP addresses into hashed values using a rotating salt. | Users; Malicious Actors | PII Leakage: Storing real IP addresses can expose user identity and location permanently. | Mitigation: IP addresses are converted into one-way hashed values using a salt that changes regularly. This helps block harmful users without storing personal information.
2026-02-05 | Honest Failure Handling: Prioritize privacy over availability during system errors. | Users | Privacy Risk: If the system cannot confirm whether data is still valid (for example, during database errors), it may accidentally show expired content. | Mitigation: If the system cannot verify content expiration, it blocks access by default, protecting privacy instead of risking exposure.
2026-02-05 | Zero Residual Data: Enforce a strict 7-day deletion policy for all metadata and system logs. | Users; System Operator | Metadata Tracking: Even if messages are deleted, stored metadata (like timestamps or summaries) could still track user behavior. | Mitigation: All metadata, summaries, and system logs are automatically deleted after 7 days, leaving no record of the interaction.
2026-02-05 | Verifiable Forgetting: Provide transparent visibility into expiration timelines. | Users | Trust Deficit: Users may not believe that their data is actually deleted. | Mitigation: Users can request a system-generated "Deletion Receipt" confirming that the encryption keys for their content have been destroyed.

