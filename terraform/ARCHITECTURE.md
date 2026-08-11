# Aeon Terraform — Architectural Decisions

This document details the core design principles and architectural constraints governing the Aeon AWS infrastructure. It serves as the primary reference for AI agents and human engineers working on the Terraform codebase.

## 1. Enterprise Layering Strategy
The infrastructure is strictly divided into functional layers to isolate the blast radius of changes. 
- **Stateful resources** (VPC, RDS, KMS, ECR) are provisioned in the `network` and `data` layers. 
- **Stateless resources** (EKS, CloudFront) are provisioned in the `eks` and `edge` layers.
- **Rule:** A `terraform apply` in the `eks` layer must *never* be capable of accidentally destroying the database. Downstream layers use `terraform_remote_state` to read outputs from upstream layers.

## 2. Authentication and Cross-Account Setup
- **Multi-Account Deployment:** `dev`, `staging`, `demo`, and `prod` each exist in completely separate AWS Accounts within an AWS Organization.
- **Assume Role Pattern:** The root Terraform execution is authenticated against a central Management/Identity account. The AWS provider in each environment strictly uses `assume_role` to securely execute changes in the target environment account.

## 3. Data Persistence & Storage
- **EBS over EFS:** Databases (Qdrant, Prometheus, Postgres) demand high I/O block storage (`ReadWriteOnce`). We rely on the AWS EBS CSI driver to dynamically provision `gp3` volumes. We explicitly *avoid* EFS due to the severe performance degradation it causes vector databases.
- **Volume Lifecycles:** When an EKS node is terminated, the attached EBS volume is safely detached. When Kubernetes reschedules the pod on a new node, the CSI driver automatically attaches the preserved volume. 
- **AWS Backup:** A centralized AWS Backup vault and plan automates daily snapshots of all RDS instances and EBS volumes, fulfilling disaster recovery (DR) requirements.

## 4. Secret Management & Zero-Downtime Rotation
- **JSON Payloads:** All application secrets and database credentials are stored in AWS Secrets Manager as fully formed JSON payloads (e.g., `{"username": "...", "password": "...", "db_url": "..."}`). This prevents secret sprawling and reduces costs.
- **Zero-Downtime Rotation:** The RDS master and application schema credentials have an AWS-managed Lambda rotation function attached. Passwords are automatically rotated every 30 days without dropping active client connections.
- **Microservice Scoping:** Secrets are namespaced per microservice (e.g., `aeon/backend/db`, `aeon/chatbot/config`) ensuring least-privilege access for pods fetching them via IRSA / External Secrets Operator.

## 5. Security & Networking Posture
- **Private by Default:** All EKS nodes, the RDS instance, and any internal Elasticache nodes reside exclusively in **Private Subnets**. They route out to the internet via NAT Gateways. There are no public IP addresses assigned to compute or database resources.
- **Encryption Everywhere:** A Customer Managed Key (CMK) is provisioned in the `data` layer. This single CMK is used to encrypt the S3 state bucket, all EBS volumes, RDS storage, and Secrets Manager payloads.
- **Edge Protection:** The `edge` layer provisions a CloudFront CDN to cache frontend assets and terminate SSL. It is fronted by an AWS WAF Web ACL utilizing AWS Managed Rules (Core rule set, SQLi protection) to block malicious traffic before it reaches the VPC.

## 6. Node Recycling (Immutable Infrastructure)
- EKS nodes are treated as ephemeral cattle, not pets.
- The Auto Scaling Group backing the EKS Managed Node Group is configured with a `max_instance_lifetime` of **14 days**.
- AWS automatically and gracefully drains older nodes, replacing them with fresh instances running the latest patched EKS AMI. This eliminates the need for manual `yum update` or OS patching cycles.
