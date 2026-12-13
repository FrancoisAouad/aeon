# ------------------------------------------------------------------------------
# KMS MODULE — Outputs
# ------------------------------------------------------------------------------

output "key_arn" {
  value       = aws_kms_key.main.arn
  description = "ARN of the Customer Managed Key."
}

output "key_id" {
  value       = aws_kms_key.main.key_id
  description = "ID of the Customer Managed Key."
}

output "alias" {
  value       = aws_kms_alias.main.name
  description = "Alias assigned to the Customer Managed Key."
}
