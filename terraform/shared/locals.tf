data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

locals {
  # Region Map to prevent hitting 32-character limits
  region_shortcodes = {
    "us-east-1"      = "ue1"
    "us-east-2"      = "ue2"
    "us-west-1"      = "uw1"
    "eu-central-1"   = "ec1"
  }
  
  # Fallback to full region name if not in map, but use shortcode if available
  region_code = lookup(local.region_shortcodes, data.aws_region.current.name, data.aws_region.current.name)

  # Used for VPCs, EKS, RDS
  regional_prefix = "${var.project_name}-${var.env}-${local.region_code}"
  # Used for IAM, S3, Route53
  global_prefix   = "${var.project_name}-${var.env}"

  base_tags = {
    Project      = var.project_name
    Environment  = var.env
    Owner        = var.owner
    ManagedBy    = "terraform"
    AWSAccountID = data.aws_caller_identity.current.account_id
    Region       = data.aws_region.current.name
  }

  common_tags = merge(local.base_tags, var.extra_tags)
}