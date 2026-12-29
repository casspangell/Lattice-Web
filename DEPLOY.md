# Deploy Lattice to AWS ECS Fargate

This is a demo deploy of the Next.js app in `Web App/` to a public HTTP URL.

- Project slug: `lattice`
- GitHub repo: `casspangell/Lattice-Web`
- AWS region: `us-east-1`
- AWS CLI profile: `agent`

The iOS app and Firebase Cloud Functions are not part of this deploy. Auth and data stay in the existing Firebase project.

## Prerequisites

- Docker, with Buildx if you build on Apple Silicon
- AWS CLI v2, using only `export AWS_PROFILE=agent`
- Permission to use the `agent` profile in `us-east-1`
- The GitHub repo `casspangell/Lattice-Web`
- Firebase web config values from `Web App/.env.example` (these are public client identifiers)

Do not use any other AWS profile. Do not read or edit `~/.aws/credentials`.

Every resource created for this project starts with `lattice` and is tagged `Project=lattice`. Do not change existing account resources that do not use that slug.

This app does not need RDS, DynamoDB, or S3. Prefer no extra data store.

HTTPS and a custom domain are out of scope for this demo. The load balancer serves HTTP only.

## Architecture

Docker image → Amazon ECR → ECS Fargate (public subnets, public IPs) → Application Load Balancer.

CloudFormation stacks:

1. `lattice-ecr` — image repository
2. `lattice-network` — VPC, two public subnets, internet gateway, security groups
3. `lattice-app` — cluster, service, ALB, logs, IAM roles, GitHub OIDC deploy role

There are no NAT gateways.

## First-time bootstrap

Run these from the repo root. Confirm each command before creating resources.

Set the shell:

```bash
export AWS_PROFILE=agent
export AWS_DEFAULT_REGION=us-east-1
export AWS_REGION=us-east-1
```

Validate templates (read-only):

```bash
aws cloudformation validate-template --template-body file://infra/ecr.yaml
aws cloudformation validate-template --template-body file://infra/network.yaml
aws cloudformation validate-template --template-body file://infra/app.yaml
```

### 1. Create the ECR stack

```bash
aws cloudformation deploy \
  --stack-name lattice-ecr \
  --template-file infra/ecr.yaml \
  --tags Project=lattice
```

### 2. Build and push the first image

Firebase `NEXT_PUBLIC_*` values are baked in at image build time. Load them from your local env file without printing secrets:

```bash
set -a
source "Web App/.env.local"
set +a

ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_URI="${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/lattice"

aws ecr get-login-password --region us-east-1 \
  | docker login --username AWS --password-stdin "${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com"

docker build \
  --platform linux/amd64 \
  --build-arg NEXT_PUBLIC_FIREBASE_API_KEY \
  --build-arg NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN \
  --build-arg NEXT_PUBLIC_FIREBASE_PROJECT_ID \
  --build-arg NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET \
  --build-arg NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID \
  --build-arg NEXT_PUBLIC_FIREBASE_APP_ID \
  -t "${ECR_URI}:latest" \
  -t "${ECR_URI}:bootstrap" \
  .

docker push "${ECR_URI}:latest"
docker push "${ECR_URI}:bootstrap"
```

`--platform linux/amd64` is required because the Fargate task is `linux/x86_64`.

### 3. Create the network stack

```bash
aws cloudformation deploy \
  --stack-name lattice-network \
  --template-file infra/network.yaml \
  --tags Project=lattice
```

### 4. Create the app stack

This stack creates an Application Load Balancer and a Fargate service. Expected cost is about $30/month while it is running.

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

aws cloudformation deploy \
  --stack-name lattice-app \
  --template-file infra/app.yaml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
    ImageUri="${ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com/lattice:latest" \
  --tags Project=lattice
```

Read the public URL:

```bash
aws cloudformation describe-stacks \
  --stack-name lattice-app \
  --query "Stacks[0].Outputs[?OutputKey=='AlbUrl'].OutputValue" \
  --output text
```

### 5. Allow the ALB hostname in Firebase Auth

In the Firebase console, add the ALB DNS name (without `http://`) to Authentication → Settings → Authorized domains. Login will fail on the public URL until that hostname is allowed.

### 6. Configure GitHub Actions

The account already has the GitHub OIDC provider. Do not create another one.

1. Copy the deploy role ARN:

```bash
aws cloudformation describe-stacks \
  --stack-name lattice-app \
  --query "Stacks[0].Outputs[?OutputKey=='GitHubDeployRoleArn'].OutputValue" \
  --output text
```

2. In GitHub: Settings → Secrets and variables → Actions → Variables, add:

- `AWS_ROLE_ARN` — the role ARN from the previous command
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

The workflow is manual (`workflow_dispatch`) and only the `main` branch can assume the deploy role.

## How to deploy a change

1. Merge or push the change to `main`.
2. In GitHub: Actions → Deploy Lattice to ECS → Run workflow.
3. Wait for the workflow to finish. It builds the image, pushes `latest` and the commit SHA, forces a new ECS deployment, and waits until the service is stable.

You can also push a new image yourself and force a deploy:

```bash
aws ecs update-service \
  --cluster lattice-cluster \
  --service lattice-service \
  --force-new-deployment

aws ecs wait services-stable \
  --cluster lattice-cluster \
  --service lattice-service
```

If you change a `NEXT_PUBLIC_*` value, rebuild and push a new image. Those values are not read from the task definition at runtime.

## How to add or change a secret

This app currently has no server-side secrets. Firebase web keys are public client identifiers and belong in the image build, not in SSM.

If a real secret is added later:

1. Store it as a SecureString. Do not put it in git or in a CloudFormation template.

```bash
aws ssm put-parameter \
  --name /lattice/EXAMPLE_SECRET \
  --type SecureString \
  --value "replace-me" \
  --overwrite
```

2. Reference it from the task definition in `infra/app.yaml`:

```yaml
Secrets:
  - Name: EXAMPLE_SECRET
    ValueFrom: !Sub arn:aws:ssm:${AWS::Region}:${AWS::AccountId}:parameter/lattice/EXAMPLE_SECRET
```

3. Update the app stack with a change set, review the change set, then execute it.

The task execution role can already read `/lattice/*` and decrypt through SSM.

## How to view logs

```bash
aws logs tail /ecs/lattice --follow
```

## Estimated monthly cost

About **$30/month** while the demo is running:

- Application Load Balancer: about $16
- Fargate 0.25 vCPU / 0.5 GB, one task: about $9
- Public IPv4 addresses, ECR storage, and CloudWatch Logs: a few dollars

Tearing the stacks down brings this to $0. There is no NAT gateway, RDS instance, or extra load balancer.

## How to tear it all down

Empty the ECR repository first, then delete stacks in reverse order.

```bash
export AWS_PROFILE=agent
export AWS_DEFAULT_REGION=us-east-1

aws ecr list-images --repository-name lattice --query 'imageIds[*]' --output json \
  > /tmp/lattice-ecr-images.json

# If the file is not empty:
aws ecr batch-delete-image \
  --repository-name lattice \
  --image-ids file:///tmp/lattice-ecr-images.json

aws cloudformation delete-stack --stack-name lattice-app
aws cloudformation wait stack-delete-complete --stack-name lattice-app

aws cloudformation delete-stack --stack-name lattice-network
aws cloudformation wait stack-delete-complete --stack-name lattice-network

aws cloudformation delete-stack --stack-name lattice-ecr
aws cloudformation wait stack-delete-complete --stack-name lattice-ecr
```

Confirm the public URL no longer responds after `lattice-app` is deleted.
