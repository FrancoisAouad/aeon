# ------------------------------------------------------------------------------
# SHARED MODULE — Outputs
# Every local defined in locals.tf that a downstream layer consumes via
# module.shared.<name> must be re-exported here.
# ------------------------------------------------------------------------------

output "common_tags" {
  value = local.common_tags
}

output "regional_prefix" {
  value = local.regional_prefix
}

output "global_prefix" {
  value = local.global_prefix
}

# EKS
output "eks_cluster_name" {
  value = local.eks_cluster_name
}

output "eks_node_group_name" {
  value = local.eks_node_group_name
}

output "eks_node_instance_type" {
  value = local.eks_node_instance_type
}

output "eks_node_desired_size" {
  value = local.eks_node_desired_size
}

output "eks_node_min_size" {
  value = local.eks_node_min_size
}

output "eks_node_max_size" {
  value = local.eks_node_max_size
}

output "eks_node_max_instance_lifetime" {
  value = local.eks_node_max_instance_lifetime
}

# VPC
output "vpc_cidr_block" {
  value = local.vpc_cidr_block
}

output "vpc_name" {
  value = local.vpc_name
}

# S3 State
output "state_bucket_name" {
  value = local.state_bucket_name
}

output "audit_bucket_name" {
  value = local.audit_bucket_name
}

# KMS
output "kms_key_alias" {
  value = local.kms_key_alias
}

output "kms_description" {
  value = local.kms_description
}

# RDS
output "rds_identifier" {
  value = local.rds_identifier
}

output "rds_engine" {
  value = local.rds_engine
}

output "rds_engine_version" {
  value = local.rds_engine_version
}

output "rds_instance_class" {
  value = local.rds_instance_class
}
