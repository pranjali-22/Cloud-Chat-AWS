# GhostChat — Testing Guide

## Prerequisites

- Node.js 20.x installed
- AWS CLI configured (`aws configure`)
- Backend deployed (`sam deploy`)
- Dependencies installed (`npm install` in the `/backend` folder)

## Setup

1. After running `sam deploy`, copy the API Gateway URL from the Outputs section:
```
   Key    ApiUrl
   Value  https://xxxxxx.execute-api.us-east-1.amazonaws.com/Prod
```

2. Open `tests/messages.test.js` and replace the API URL at the top:
```javascript
   const API = "https://xxxxxx.execute-api.us-east-1.amazonaws.com/Prod";
```

## Running Tests

From the `/backend` folder run:
```bash
node node_modules/jest/bin/jest.js --verbose --testTimeout=30000 tests/messages.test.js
```

## What the Tests Cover

| # | Test | What it checks |
|---|------|----------------|
| 1 | Send a text message | Message is created and saved successfully |
| 2 | Sent/received lists | Message appears in sender's sent list and receiver's received list |
| 3 | Retrieve a message | Sender and receiver can retrieve and decrypt the message |
| 4 | Unauthorized access | A third party user gets a 403 Forbidden |
| 5 | Expiry field | Message expiry is set to ~48 hours from creation |
| 6 | File attachment | A message with a file can be sent and retrieved correctly |
| 7 | Expired message | A message older than 48 hours returns 404 and cannot be retrieved |

## Expected Output
```
PASS tests/messages.test.js
  GhostChat Message Tests
    ✓ should send a text message successfully
    ✓ should appear in sender sent list and receiver received list
    ✓ should retrieve a sent message successfully
    ✓ should return 403 if user is not sender or receiver
    ✓ should set expiry to ~48 hours from now
    ✓ should send a message with a file attachment
    ✓ should return 404 for a message that expired 49 hours ago

Tests: 7 passed, 7 total
```

## Notes

- Tests 1–6 hit the **live deployed API** and create real data in your AWS account
- Test 7 writes a fake expired item directly to DynamoDB via the AWS CLI to simulate a 49-hour-old message without waiting
- The `beforeAll` block registers two test users (`testuser_sender` and `testuser_receiver`) before the tests run — if they already exist from a previous run, registration will return 409 which is fine and won't affect the tests
- Test data is **not cleaned up** after the run — expired items will be auto-deleted by DynamoDB TTL within 48 hours