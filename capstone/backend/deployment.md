# GhostChat — Deployment Guide

## Prerequisites
- [AWS CLI](https://aws.amazon.com/cli/) configured (`aws configure`)
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)
- Node.js 20.x
- An AWS account with permissions to create Lambda, DynamoDB, S3, IAM, and API Gateway resources

## First-Time Setup

1. **Clone the repo**
```bash
   git clone <repo-url>
   cd ghostchat
```

2. **Install dependencies** for each function
```bash
   cd functions/ghostchat-register && npm install && cd ../..
   cd functions/ghostchat-login && npm install && cd ../..
   # repeat for each function folder
```

3. **Set your environment variables**
```bash
   cp .env.example .env
   # Edit .env and fill in JWT_SECRET and any other values
```

## Local Development
```bash
sam build
sam local start-api --port 3001
```

API will be available at `http://localhost:3001`

> Note: Local runs still read/write to your real AWS DynamoDB and S3.
> Make sure your AWS CLI credentials are configured.

## Deploy to AWS
```bash
sam build
sam deploy --guided   # first time — walks you through setup and creates samconfig.toml
sam deploy            # subsequent deploys
```

After deploy, the API Gateway URL is printed in the Outputs section.

## Stack Resources Created

| Resource | Name |
|---|---|
| S3 Bucket | ghost-chat-media |
| DynamoDB Table | ghost_messages |
| DynamoDB Table | ghost_users |
| Lambda Functions | ghostchat-register, ghostchat-login, ghostchat-post-message-media, ghostchat-get-message-media, list-receiver, list-sent |
| IAM Role | ghostchat-lambda-role |

## Tear Down
```bash
sam delete --stack-name ghostchat
```
> The S3 bucket must be emptied manually before deletion.