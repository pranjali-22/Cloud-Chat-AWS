import pytest
from ghost_chat_mocks import GhostChatSystem



@pytest.fixture
def system():
    return GhostChatSystem()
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