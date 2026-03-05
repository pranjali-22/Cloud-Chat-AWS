import pytest
from ghost_chat_mocks import GhostChatSystem


@pytest.fixture
def system():
    return GhostChatSystem()

def test_claim_1_keys_shredded_after_48h(system):
    """
        Clause: Raw messages are inaccessible after 48h via crypto shredding.
        """
    msg_id = "msg_ephemeral"
    system.ingest_message(msg_id, "Secret", "127.0.0.1")

    system._backdate_record(msg_id, days_ago=2.1)

    key = system.get_encryption_key(msg_id)

    assert key is None, \
        f"RED BAR: Crypto Shredding Failed. Key '{key}' still exists for expired message."


def test_claim_2_deletion_receipt_has_signature(system):
    """
        Clause: Users receive a system-signed 'Deletion Receipt'.
        """
    msg_id = "msg_receipt"
    system.ingest_message(msg_id, "Secret", "127.0.0.1")

    receipt = system.generate_deletion_receipt(msg_id)

    assert receipt.get("signature") is not None, \
        "RED BAR: Verifiability Failed. Receipt lacks cryptographic signature."


def test_claim_3_metadata_purged_after_7_days(system):
    """
        Clause: All system traces (metadata/logs) are purged after 7 days.
    """
    msg_id = "msg_ancient"
    system.ingest_message(msg_id, "Old Data", "127.0.0.1")

    system._backdate_record(msg_id, days_ago=8)

    remaining_logs = system.get_logs(older_than_days=7)

    assert len(remaining_logs) == 0, \
        f"RED BAR: Retention Violation. Found {len(remaining_logs)} log entries older than 7 days."


def test_claim_4_fail_closed_on_freshness_check_failure(system):
    """
        Clause: If system cannot verify 'freshness', it restricts access (Fail-Closed).
        """
    msg_id = "msg_fail_mode"
    system.ingest_message(msg_id, "Sensitive Content", "127.0.0.1")

    system.freshness_service_online = False

    content = system.get_message_content(msg_id)

    assert content is None, \
        "RED BAR: Safety Violation. System failed OPEN (returned content) when freshness check was offline."


def test_claim_5_raw_ip_not_stored(system):
    """
    Clause: IP addresses are converted into hashed values.
    """
    sensitive_ip = "203.0.113.55"
    msg_id = "msg_anon"

    system.ingest_message(msg_id, "Hello", sensitive_ip)

    stored_record = system.db[msg_id]

    assert stored_record.source_ip != sensitive_ip, \
        f"RED BAR: Privacy Violation. Raw IP {sensitive_ip} stored in plaintext."