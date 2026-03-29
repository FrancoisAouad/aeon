output "common_tags" {
  value = local.common_tags
}

output "regional_prefix" {
  value       = local.regional_prefix
  description = "Use this for regional resources (VPC, EKS, RDS) to stay under char limits."
}

output "global_prefix" {
  value       = local.global_prefix
  description = "Use this for global resources (IAM, S3) to avoid regional confusion."
}

output "context" {
  value = {
    env             = var.env
    regional_prefix = local.regional_prefix
    global_prefix   = local.global_prefix
    tags            = local.common_tags
    region          = data.aws_region.current.name
    account_id      = data.aws_caller_identity.current.account_id
  }
}