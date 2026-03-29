# GhostChat — Deployment Guide

## Prerequisites

- [AWS CLI](https://aws.amazon.com/cli/) configured (`aws configure`)
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)
- Node.js 20.x
- An AWS account with permissions to create Lambda, DynamoDB, S3, IAM, and API Gateway resources

---

## First-Time Setup

### 1. Clone the repository

```bash
git clone <repo-url>
cd ghostchat
cd backend
```

### 2. Configure AWS credentials

```bash
aws configure
```

Enter your AWS Access Key ID, Secret Access Key, and set the default region to `us-east-1`.

Verify your credentials are working:

```bash
aws sts get-caller-identity
```

### 3. Create the SAM artifacts bucket

SAM needs an S3 bucket to upload Lambda code before deploying:

```bash
aws s3 mb s3://ghostchat-sam-artifacts --region us-east-1
```

### 4. Create the KMS encryption key (first time only)

This key is used to encrypt every message. You only need to do this once per AWS account.

```powershell
$keyId = (aws kms create-key --description "ghostchat-message-encryption" --region us-east-1 | ConvertFrom-Json).KeyMetadata.KeyId

aws kms create-alias --alias-name alias/ghostchat --target-key-id $keyId --region us-east-1
```

Verify the alias was created:

```powershell
aws kms list-aliases --region us-east-1 | Select-String "ghostchat"
```

You should see `alias/ghostchat` in the output. If you do, the key is ready — you do not need to touch this again.

### 5. Create the IP salt SSM parameter (first time only)

This salt is used to hash sender IP addresses for privacy. You only need to do this once.

```powershell
$salt = [System.Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

aws ssm put-parameter `
  --name "/ghostchat/ip_salt" `
  --value $salt `
  --type "SecureString" `
  --region us-east-1
```

Verify the parameter was stored:

```bash
aws ssm get-parameter --name "/ghostchat/ip_salt" --region us-east-1
```

You should see the parameter details returned. If you do, the salt is set — you do not need to touch this again.



---

## Deploy to AWS

### First deploy (guided)

Run the guided deploy on your very first deployment. It will ask you a series of questions and save your answers to `samconfig.toml` so you never have to answer them again.

```bash
sam build
sam deploy --guided
```

When prompted, enter the following:

| Prompt | Value |
|---|---|
| Stack Name | `ghostchat` |
| AWS Region | `us-east-1` |
| Confirm changes before deploy | `Y` |
| Allow SAM CLI IAM role creation | `Y` |
| Disable rollback | `N` |
| Save arguments to samconfig.toml | `Y` |

Once complete, the API Gateway URL is printed in the Outputs section. Copy it — you will need it for the frontend `BASE_URL`.

### Subsequent deploys

After the first deploy, all your settings are saved in `samconfig.toml`. Just run:

```bash
sam build
sam deploy
```

---

## Stack Resources Created

| Resource | Name |
|---|---|
| S3 Bucket | `ghost-chat-media-<account-id>` |
| DynamoDB Table | `ghost_messages` |
| DynamoDB Table | `ghost_users` |
| Lambda | `ghostchat-register` |
| Lambda | `ghostchat-login` |
| Lambda | `ghostchat-post-message-media` |
| Lambda | `ghostchat-get-message-media` |
| Lambda | `list-receiver` |
| Lambda | `list-sent` |
| Lambda | `ghostchat-get-user-exists` |
| IAM Role | `ghostchat-lambda-role` |

---

## Re-deploying from Scratch

If you need to recreate the stack from scratch (e.g. after a failed delete), re-run steps 3–5 before deploying.

> **Note:** Skip steps 4 and 5 if the KMS key and SSM parameter already exist in your account. Check with:
> ```bash
> aws kms list-aliases --region us-east-1 | Select-String "ghostchat"
> aws ssm get-parameter --name "/ghostchat/ip_salt" --region us-east-1
> ```

```powershell
# Recreate artifacts bucket
aws s3 mb s3://ghostchat-sam-artifacts --region us-east-1

# Recreate IP salt (only if it no longer exists)
$salt = [System.Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

aws ssm put-parameter `
  --name "/ghostchat/ip_salt" `
  --value $salt `
  --type "SecureString" `
  --region us-east-1
```

Then deploy as normal:

```bash
sam build && sam deploy
```

---

## Tear Down

```bash
sam delete --stack-name ghostchat
```

> **Note:** The S3 media bucket must be emptied manually before deletion:
> ```bash
> aws s3 rm s3://ghost-chat-media-<account-id> --recursive
> ```