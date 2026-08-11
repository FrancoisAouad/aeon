# ------------------------------------------------------------------------------
# BACKUP MODULE — Outputs
# ------------------------------------------------------------------------------

output "vault_arn" {
  value       = aws_backup_vault.main.arn
  description = "ARN of the backup vault."
}

output "vault_name" {
  value       = aws_backup_vault.main.name
  description = "Name of the backup vault."
}

output "plan_id" {
  value       = aws_backup_plan.main.id
  description = "ID of the backup plan."
}

output "role_arn" {
  value       = aws_iam_role.backup.arn
  description = "ARN of the IAM role AWS Backup assumes."
}
