# GhostChat — Getting Started

## 1. Deploy the Backend

```bash
cd backend
```

Follow the instructions in `Backend-deployment.md` to deploy the backend to AWS. Once complete, copy the API Gateway URL printed in the Outputs section.

## 2. Configure the Frontend

```bash
cd frontend
```

Open `src/services/config.js` and replace the `BASE_URL` with the API Gateway URL from the deployment output:

```js
export const BASE_URL = "https://<your-api-id>.execute-api.us-east-1.amazonaws.com/Prod";
```

## 3. Run the Frontend

```bash
npm run dev
```