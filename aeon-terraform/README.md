# Aeon Terraform — Project Structure & Design Plan

## Folder structure

```
aeon-terraform/
├── state/                      # Run once to create S3 + DynamoDB for remote state
│   ├── main.tf
│   ├── outputs.tf
│   └── variables.tf
│
├── envs/
│   ├── dev/
│   │   ├── main.tf                 # Calls all modules with dev-specific values
│   │   ├── variables.tf
│   │   ├── terraform.tfvars        # Dev values (committed — no secrets)
│   │   ├── backend.tf              # Points to S3 key: aeon/dev/terraform.tfstate
│   │   └── outputs.tf
│   ├── uat/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── terraform.tfvars
│   │   ├── backend.tf              # key: aeon/uat/terraform.tfstate
│   │   └── outputs.tf
│   └── prod/
│       ├── main.tf
│       ├── variables.tf
│       ├── terraform.tfvars
│       ├── backend.tf              # key: aeon/prod/terraform.tfstate
│       └── outputs.tf
│
├── modules/
│   ├── vpc/                        # VPC, subnets (public/private), NAT, IGW, route tables
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── eks/                        # EKS cluster, managed node groups, OIDC, add-ons
│   │   ├── main.tf
│   │   ├── node_groups.tf
│   │   ├── addons.tf               # EBS CSI, CoreDNS, kube-proxy, VPC CNI
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── rds/                        # RDS PostgreSQL, subnet group, parameter group, SG
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── elasticache/                # Redis replication group, subnet group, SG
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── ecr/                        # ECR repos for nestjs-api, aeon (fastapi), n8n
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── iam/                        # IRSA roles (pods → AWS), node instance profiles
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── alb/                        # ALB ingress controller, ACM cert, Route53 record
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── k8s/                        # Namespaces, service accounts, RBAC, config maps
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── helm/                       # Helm releases for all app services
│   │   ├── main.tf                 # nestjs-api, aeon, n8n, qdrant, ollama
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── observability/              # Prometheus, Grafana, Loki, Tempo, OTel via Helm
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── secrets/                    # AWS Secrets Manager entries + external-secrets CRDs
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   └── dns/                        # Route53 hosted zone, ACM cert validation
│       ├── main.tf
│       ├── variables.tf
│       └── outputs.tf
│
├── shared/
│   ├── locals.tf                   # Common tags, name prefix helper
│   ├── variables.tf                # Shared variable definitions
│   └── data.tf                     # AWS data sources (AZs, AMIs, caller identity)
│
├── .terraform-version              # Pin terraform version (used by tfenv)
├── .tflint.hcl                     # Linting rules
└── README.md
```

---

## Remote state (state/)

Run this **once per AWS account** before anything else.

```hcl
# state/main.tf
resource "aws_s3_bucket" "state" {
  bucket = "aeon-terraform-state-${var.account_id}"

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "state" {
  bucket = aws_s3_bucket.state.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_dynamodb_table" "lock" {
  name         = "aeon-terraform-locks"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "LockID"

  attribute {
    name = "LockID"
    type = "S"
  }

  lifecycle {
    prevent_destroy = true
  }
}
```

---

## Migrating state/ bootstrap state into S3

After the first `terraform apply` in `state/`, the state file lives locally on your machine.
You must migrate it into the S3 bucket it just created so it is never lost and never committed to git.

**Step-by-step:**

```bash
# 1. Run the initial apply (state file is local at this point)
cd state/
terraform init
terraform apply

# 2. Note the outputs — you will need the bucket name
# state_bucket_name  = "aeon-terraform-state-123456789"
# dynamodb_lock_table = "aeon-terraform-locks"

# 3. Add the backend block to state/main.tf
```

```hcl
# state/main.tf — add this terraform block at the top
terraform {
  backend "s3" {
    bucket         = "aeon-terraform-state-123456789"   # value from output above
    key            = "aeon/state/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "aeon-terraform-locks"
    encrypt        = true
  }
}
```

```bash
# 4. Migrate the local state into S3
terraform init -migrate-state

# Terraform will ask: "Do you want to copy existing state to the new backend?"
# Type: yes

# 5. Verify the local state file is now empty / safe to delete
terraform state list   # should show all resources pulled from S3

# 6. Delete the local state file — it now lives in S3
rm terraform.tfstate
rm terraform.tfstate.backup   # if it exists

# 7. Commit state/main.tf with the backend block added
git add state/main.tf
git commit -m "chore: migrate state bootstrap to S3 backend"
```

After this, the `state/` folder is treated like any other env — its state lives in S3 under the key `aeon/state/terraform.tfstate` and is never committed to git. The `.gitignore` already excludes `*.tfstate` files.

> **Important:** `state/` is never run by CI/CD. It is always applied manually by a human with admin credentials. The CI role it creates does not have permission to modify the state bucket itself.

---

## Backend config per env

Each env has its own state key in the same S3 bucket.

```hcl
# envs/dev/backend.tf
terraform {
  backend "s3" {
    bucket         = "aeon-terraform-state-<account_id>"
    key            = "aeon/dev/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "aeon-terraform-locks"
    encrypt        = true
  }
}
```

```hcl
# envs/prod/backend.tf
terraform {
  backend "s3" {
    bucket         = "aeon-terraform-state-<account_id>"
    key            = "aeon/prod/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "aeon-terraform-locks"
    encrypt        = true
  }
}
```

---

## Environment entrypoint pattern

Each env `main.tf` simply calls modules with env-specific values.
No logic lives in envs/ — only variable values.

```hcl
# envs/dev/main.tf
locals {
  env    = "dev"
  region = "us-east-1"
}

module "vpc" {
  source             = "../../modules/vpc"
  env                = local.env
  cidr               = var.vpc_cidr
  availability_zones = var.availability_zones
}

module "eks" {
  source          = "../../modules/eks"
  env             = local.env
  cluster_name    = "aeon-${local.env}"
  vpc_id          = module.vpc.vpc_id
  private_subnets = module.vpc.private_subnet_ids
  node_instance_types = var.node_instance_types
  desired_capacity    = var.desired_capacity
  min_capacity        = var.min_capacity
  max_capacity        = var.max_capacity
}

module "rds" {
  source          = "../../modules/rds"
  env             = local.env
  vpc_id          = module.vpc.vpc_id
  private_subnets = module.vpc.private_subnet_ids
  instance_class  = var.db_instance_class
  db_name         = "aeon-backend"
  username        = var.db_username    # pulled from tfvars, never hardcoded
}

module "elasticache" {
  source          = "../../modules/elasticache"
  env             = local.env
  vpc_id          = module.vpc.vpc_id
  private_subnets = module.vpc.private_subnet_ids
  node_type       = var.cache_node_type
}

module "ecr" {
  source   = "../../modules/ecr"
  env      = local.env
  services = ["aeon-ai", "aeon-backend", "n8n"]
}

module "iam" {
  source       = "../../modules/iam"
  env          = local.env
  cluster_name = module.eks.cluster_name
  oidc_url     = module.eks.oidc_provider_url
}

module "secrets" {
  source = "../../modules/secrets"
  env    = local.env
  secrets = {
    db_password      = var.db_password       # injected via CI env vars
    jwt_secret       = var.jwt_secret
    google_client_id = var.google_client_id
  }
}

module "k8s" {
  source       = "../../modules/k8s"
  env          = local.env
  cluster_name = module.eks.cluster_name
  namespaces   = ["aeon", "ingress"]
}

module "helm" {
  source          = "../../modules/helm"
  env             = local.env
  cluster_name    = module.eks.cluster_name
  ecr_registry    = module.ecr.registry_url
  db_host         = module.rds.endpoint
  cache_host      = module.elasticache.endpoint
  secrets_arn     = module.secrets.secrets_arn
}

module "observability" {
  source       = "../../modules/observability"
  env          = local.env
  cluster_name = module.eks.cluster_name
  grafana_admin_password = var.grafana_admin_password
}

module "alb" {
  source       = "../../modules/alb"
  env          = local.env
  vpc_id       = module.vpc.vpc_id
  cluster_name = module.eks.cluster_name
  domain       = var.domain
}
```

---

## Terraform variable strategy

```
tfvars files  → non-secret config (instance sizes, CIDR blocks, replica counts)
CI env vars   → secrets (db passwords, JWT secrets, API keys)
Secrets Mgr   → runtime secrets injected into pods via external-secrets operator
```

```hcl
# envs/dev/terraform.tfvars
vpc_cidr            = "10.0.0.0/16"
availability_zones  = ["us-east-1a", "us-east-1b"]
node_instance_types = ["t3.medium"]
desired_capacity    = 2
min_capacity        = 1
max_capacity        = 4
db_instance_class   = "db.t3.micro"
cache_node_type     = "cache.t3.micro"
domain              = "dev.aeon.com"
```

```hcl
# envs/prod/terraform.tfvars
vpc_cidr            = "10.1.0.0/16"
availability_zones  = ["us-east-1a", "us-east-1b", "us-east-1c"]
node_instance_types = ["t3.large"]
desired_capacity    = 3
min_capacity        = 2
max_capacity        = 10
db_instance_class   = "db.t3.medium"
cache_node_type     = "cache.t3.small"
domain              = "aeon.com"
```

---

## Shared locals (naming convention)

```hcl
# shared/locals.tf
locals {
  name_prefix = "aeon-${var.env}"

  common_tags = {
    Project     = "aeon"
    Environment = var.env
    ManagedBy   = "terraform"
    Owner       = "platform-team"
  }
}
```

---

## EKS best practices applied

- **Private node groups** — nodes in private subnets only, ALB in public
- **IRSA** (IAM Roles for Service Accounts) — pods get scoped AWS permissions, no instance role abuse
- **Managed node groups** — AWS handles node lifecycle, AMI patching
- **EBS CSI driver** — for persistent volumes (Qdrant, Ollama model storage)
- **External Secrets Operator** — syncs AWS Secrets Manager → K8s secrets, no secrets in tfvars or git
- **Cluster autoscaler** — deployed via Helm module
- **AWS Load Balancer Controller** — manages ALB ingress per service
- **Separate namespaces** — `aeon` for app services, `observability` for the monitoring stack
- **Separate node groups per env** — dev uses spot instances, prod uses on-demand

---

## Deployment order

```
1. state/         → terraform apply (once, manual)
2. envs/<env>/        → module.vpc
3.                    → module.eks
4.                    → module.ecr
5.                    → module.iam
6.                    → module.rds + module.elasticache
7.                    → module.k8s
8.                    → module.secrets
9.                    → module.alb
10.                   → module.helm        (deploys apps)
11.                   → module.observability (deploys monitoring stack)
```

Terraform handles dependency resolution automatically via `depends_on` and output references — you don't need to apply modules individually in most cases. The order above matters only for the first `apply`.

---

## Tools to install

```bash
# Terraform version manager
brew install tfenv
tfenv install 1.7.0
tfenv use 1.7.0

# Linting
brew install tflint

# Security scanning
brew install tfsec

# Cost estimation
brew install infracost

# AWS CLI
brew install awscli
```