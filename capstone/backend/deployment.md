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
2. aws configure  - give details make sure the region is us-east1
3. aws sts get-caller-identity
4. aws s3 mb s3://ghostchat-sam-artifacts --region us-east-1
5. $keyId = (aws kms create-key --description "ghostchat-message-encryption" --region us-east-1 | ConvertFrom-Json).KeyMetadata.KeyId

aws kms create-alias --alias-name alias/ghostchat --target-key-id $keyId --region us-east-1

4. aws kms list-aliases --region us-east-1 | Select-String "ghostchat"
5. $salt = [System.Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

aws ssm put-parameter `
  --name "/ghostchat/ip_salt" `
  --value $salt `
  --type "SecureString" `
  --region us-east-1

6. aws ssm get-parameter --name "/ghostchat/ip_salt" --region us-east-1

7. # Recreate artifacts bucket
aws s3 mb s3://ghostchat-sam-artifacts --region us-east-1

# Recreate SSM parameter
$salt = [System.Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
aws ssm put-parameter --name "/ghostchat/ip_salt" --value $salt --type "SecureString" --region us-east-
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