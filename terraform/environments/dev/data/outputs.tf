# ------------------------------------------------------------------------------
# OUTPUTS — Consumed by the EKS layer via terraform_remote_state
# ------------------------------------------------------------------------------

output "kms_key_arn" {
  value = module.kms.key_arn
}

output "rds_endpoint" {
  value = module.database.endpoint
}

output "rds_master_secret_arn" {
  value = module.database.master_secret_arn
}

output "rds_app_secret_arn" {
  value = module.database.app_secret_arn
}

output "backup_vault_arn" {
  value = module.backup.vault_arn
}
