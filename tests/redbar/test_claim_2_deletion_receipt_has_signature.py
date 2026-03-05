import pytest
from ghost_chat_mocks import GhostChatSystem



@pytest.fixture
def system():
    return GhostChatSystem()


def test_claim_2_deletion_receipt_has_signature(system):
    """
        Clause: Users receive a system-signed 'Deletion Receipt'.
        """
    msg_id = "msg_receipt"
    system.ingest_message(msg_id, "Secret", "127.0.0.1")

    receipt = system.generate_deletion_receipt(msg_id)

    assert receipt.get("signature") is not None, \
        "RED BAR: Verifiability Failed. Receipt lacks cryptographic signature."