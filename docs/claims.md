# Claims list

List the claims you intend to prove. Each claim should link to a CCT entry and evidence block.
<!-- 
Claim ID:
Clause:
Enforcement point:
Evidence link:
Notes: -->


---

## Claim 1
**Clause:**  
Enforced Ephemerality: Raw messages and media are guaranteed to be inaccessible after the 48-hour window through application-layer blocking and cryptographic shredding.

**Enforcement point:**  
API Gateway (Freshness Check) and DynamoDB (Key Deletion Service)

**Evidence link:**  
docs/cct_v1.md (Claim 1) and docs/evidence_plan.md (Claim 1)

**Notes:**  
This is a two-tier enforcement:
1. The API blocks access based on time.  
2. The deletion of the encryption key makes the physical data unreadable.  


---

## Claim: 2
**Clause:**  
Verifiable Forgetting: Users receive transparent visibility into expiration timelines and can request a system-signed "Deletion Receipt" to verify the destruction of content keys.

**Enforcement point:**  
Metadata API and Deletion Receipt Microservice

**Evidence link:**  
 docs/cct_v1.md (Claim 2) and docs/evidence_plan.md (Claim 2)

**Notes:**  
Provides the user with cryptographic proof that the platform has relinquished control over the data.  


---

## Claim: 3 (Removed)
**Clause:**  
Zero Residual Data: GhostChat does not store conversation transcripts, behavioral profiles, or summaries. All system traces (metadata/logs) are purged after 7 days.

**Enforcement point:**  
DynamoDB TTL (Time To Live) and CloudWatch Log Retention Policies

**Evidence link:**  
 docs/cct_v1.md (Claim 3) and docs/evidence_plan.md (Claim 3)
 
**Notes:**  
Ensures that even the "footprint" of a conversation is erased shortly after the content itself is destroyed.  


---

## Claim: 4
**Clause:**  
Honest Failure Handling: The system prioritizes privacy over availability. If the system cannot verify the "freshness" of data, it will restrict access.

**Enforcement point:**  
API Authorization Middleware / Lambda Logic

**Evidence link:**  
 docs/cct_v1.md (Claim 4) and docs/evidence_plan.md (Claim 4)

**Notes:**  
This "Fail-Closed" design ensures that a database timeout or system error results in a 404/500 error rather than accidentally serving expired content.  


---

## Claim: 5
**Clause:**  
Anonymized Safety: Abuse prevention (rate-limiting and prohibited content blocking) is performed using one-way hashes, ensuring no plaintext PII or identifiable media is stored.

**Enforcement point:**  
Ingest Lambda (Media Hashing) and IP Salting Service

**Evidence link:**  
 docs/cct_v1.md (Claim 5) and docs/evidence_plan.md (Claim 5)

**Notes:**  
Protects the platform from illegal content and DDoS attacks without compromising the anonymity of legitimate users.
