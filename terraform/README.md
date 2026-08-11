# Aeon Terraform — Enterprise Layered Architecture

This repository uses a **Layered Terraform Architecture** for deploying AWS EKS infrastructure. This is the gold standard for enterprise Terraform, strictly isolating the blast radius of stateful components (RDS, KMS) from stateless ones (EKS, Edge).

## Architecture & Design Decisions

1. **Layered State:** We use cleanly named directories (`state`, `network`, `data`, `eks`, `edge`). Each environment (`dev`, `staging`, `demo`, `prod`) has these layers, and each layer has its own Terraform state file in an S3 bucket to strictly isolate blast radius.
2. **Native S3 State Locking:** We use Terraform 1.8+ native S3 state locking mechanism, avoiding the need for DynamoDB lock tables.
3. **Assume Role (Cross-Account):** The Terraform `aws` provider is configured with an `assume_role` block to seamlessly deploy across dev/staging/prod accounts from a central identity profile.
4. **Storage & Encryption:**
   - **EBS vs EFS:** We rely on Kubernetes native **EBS (`gp3`)** volumes for data persistence (Qdrant, Ollama, Prometheus) since they expect block storage (`ReadWriteOnce`). EFS is deliberately not used due to its performance penalty for databases.
   - **KMS:** All EBS volumes, S3 buckets, and RDS instances are strictly encrypted using a Customer Managed KMS Key (CMK) provisioned in the `data` layer.
5. **Node Recycling:** EKS nodes are treated as ephemeral. The EKS Managed Node Group has a `max_instance_lifetime` of **14 days**. AWS gracefully drains and terminates older nodes, automatically attaching their persistent EBS volumes to the replacement nodes via the EBS CSI driver.
6. **RDS & JSON Secret Rotation:** AWS Secrets Manager stores a single JSON secret (containing `username`, `password`, `host`, `dbname`, etc.) for each component (e.g., master, app). An AWS native Secret Rotation Lambda automatically rotates the passwords with zero downtime. 
7. **AWS Backup:** A centralized AWS Backup Plan takes daily snapshots of the RDS instance and all EBS volumes attached to EKS pods.
8. **AWS WAF (Web Application Firewall):** The `edge` layer (CloudFront CDN) is protected by an AWS WAF Web ACL configured with AWS Managed Rules (Core Rule Set, SQLi, Known Bad Inputs).

## Directory Structure

```text
terraform/
├── modules/                 
│   ├── network/             # VPC, IGW, NAT Gateways
│   ├── kms/                 # Customer Managed Key + alias (shared encryption primitive)
│   ├── database/            # RDS Postgres + JSON Secrets + rotation (one credential lifecycle)
│   ├── backup/              # AWS Backup vault, plan, and selections
│   ├── eks/                 # EKS Control Plane, 3x t3.large, EBS CSI Driver, Node Recycling
│   └── edge/                # Route53 Zones, ACM Certificates, CloudFront CDN + WAF
├── shared/
│   ├── locals.tf            # Naming conventions, tags, and strings
│   └── outputs.tf           # Shared outputs for environments
└── environments/
    ├── dev/
    │   ├── state/           # Bootstraps S3 state bucket for dev account (Native S3 Locks)
    │   ├── network/         # (State: s3/network.tfstate) 
    │   ├── data/            # (State: s3/data.tfstate) 
    │   ├── eks/             # (State: s3/eks.tfstate) 
    │   └── edge/            # (State: s3/edge.tfstate) 
    ├── staging/             
    ├── demo/                
    └── prod/                
```

## Layer Execution Order

To deploy a new environment (e.g., `dev`):

1. **`state`**: Run once locally per account to create the audited, KMS-encrypted S3 state bucket using native S3 locks.
2. **`network`**: Provisions the VPC across 3 AZs with Public and Private Subnets. EKS nodes, RDS, and workloads live strictly in Private subnets.
3. **`data`**: Provisions the KMS CMK, the RDS Postgres database in Private Subnets, JSON Secrets in Secrets Manager (with rotation Lambda), and the AWS Backup Vault & Plan.
4. **`eks`**: Provisions the EKS cluster and managed node group (3 `t3.large` instances) in Private Subnets. Deploys the EBS CSI driver.
5. **`edge`**: Provisions the Route53 Hosted Zone, ACM SSL certificate, CloudFront CDN, and the AWS WAF Web ACL.

*Note: Downstream layers (like `data` and `eks`) read outputs from upstream layers (like `network`) using the `terraform_remote_state` data source.*

## Layers vs. modules

These are two different boundaries and they are deliberately **not** 1:1:

- A **layer** (`environments/<env>/<layer>`) is a *state* boundary. It exists to isolate blast radius, and it is a pure composition — it wires modules together and declares no resources of its own.
- A **module** (`modules/<name>`) is a *reuse* boundary. It is one coherent thing with a narrow interface.

The `data` layer, for example, composes three modules rather than being backed by a single `data` module: `kms` (a primitive also consumed by the `eks` layer for EBS encryption), `database` (the instance plus the full lifecycle of its credentials, which cannot be meaningfully split — the secret payload embeds the endpoint and rotation targets that instance), and `backup` (cross-layer by nature, protecting both the RDS instance here and EBS volumes created in the `eks` layer). A module whose scope is identical to its layer's scope would add no information over the layer boundary itself.

## Bootstrapping a new environment

`network`, `data`, `eks`, and `edge` each ship with an `s3` backend block whose `bucket`/`key`/`kms_key_id` are commented out — they can't be known until `state` has run once, and `terraform_remote_state` data sources point at a local-path placeholder for the same reason. After the first `state` apply:

```bash
cd environments/dev/state
terraform init
terraform apply
# note the outputs: state_bucket_name, kms_key_arn / kms_key_alias
```

Then, for each of `network`, `data`, `eks`, `edge` in order:

1. Uncomment the `backend "s3"` block in that layer's `providers.tf` and fill in `bucket` (from `state_bucket_name`) and a unique `key` (`network.tfstate`, `data.tfstate`, `eks.tfstate`, `edge.tfstate`) and `kms_key_id` (from `kms_key_arn`).
2. In `data` and `eks`, swap the `terraform_remote_state` blocks' local-path `path` placeholder for the real `backend = "s3"` config pointing at the upstream layer's state key.
3. Run `terraform init` (add `-migrate-state` if the layer already has local state from a prior test run) and `terraform apply`.

**`edge` has one extra manual dependency:** Terraform never creates the Application Load Balancer — the AWS Load Balancer Controller provisions it from the `eks` layer's Helm-deployed Ingress resources. After the first Helm install, run `kubectl get ingress -n <namespace>` and pass its address as `alb_dns_name` (see `environments/dev/edge/terraform.tfvars.example`) before applying the `edge` layer.