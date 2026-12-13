# ------------------------------------------------------------------------------
# SHARED LOCALS & STRINGS
# All naming conventions, common tags, and static string variables are
# centralized here to keep infrastructure modules clean.
# ------------------------------------------------------------------------------

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

locals {
  # Naming & Identifiers
  project_name = var.project_name
  environment  = var.env

  # Region Map to prevent hitting 32-character limits on certain AWS resources
  region_shortcodes = {
    "us-east-1"    = "ue1"
    "us-east-2"    = "ue2"
    "us-west-1"    = "uw1"
    "eu-central-1" = "ec1"
  }

  region_code = lookup(local.region_shortcodes, data.aws_region.current.name, data.aws_region.current.name)

  # Standard Prefixes
  regional_prefix = "${local.project_name}-${local.environment}-${local.region_code}"
  global_prefix   = "${local.project_name}-${local.environment}"

  # EKS Settings
  eks_cluster_name               = local.regional_prefix
  eks_node_group_name            = "${local.eks_cluster_name}-main"
  eks_node_instance_type         = "t3.large"
  eks_node_desired_size          = 3
  eks_node_min_size              = 3
  eks_node_max_size              = 5
  eks_node_max_instance_lifetime = 1209600 # 14 days in seconds

  # VPC Settings
  vpc_cidr_block = "10.0.0.0/16"
  vpc_name       = "${local.regional_prefix}-vpc"

  # S3 State Settings
  state_bucket_name = "${local.global_prefix}-tfstate-${data.aws_caller_identity.current.account_id}"
  audit_bucket_name = "${local.global_prefix}-tfstate-audit-${data.aws_caller_identity.current.account_id}"

  # KMS Settings
  kms_key_alias   = "alias/${local.regional_prefix}-cmk"
  kms_description = "Customer Managed Key for ${local.project_name} ${local.environment} environment"

  # RDS Settings
  rds_identifier     = "${local.regional_prefix}-db"
  rds_engine         = "postgres"
  rds_engine_version = "18"           # Matches the Postgres version used in the Helm chart
  rds_instance_class = "db.t4g.small" # Using gravitation for cost/perf, can be scaled

  # Tags
  base_tags = {
    Project      = local.project_name
    Environment  = local.environment
    ManagedBy    = "terraform"
    AWSAccountID = data.aws_caller_identity.current.account_id
    Region       = data.aws_region.current.name
  }

  common_tags = merge(local.base_tags, var.extra_tags)
}