# ------------------------------------------------------------------------------
# DATABASE MODULE — Outputs
# ------------------------------------------------------------------------------

output "instance_arn" {
  value       = aws_db_instance.main.arn
  description = "ARN of the RDS instance. Pass to the backup module to protect it."
}

output "endpoint" {
  value       = aws_db_instance.main.endpoint
  description = "Connection endpoint (host:port) for the RDS instance."
}

output "address" {
  value       = aws_db_instance.main.address
  description = "Hostname of the RDS instance."
}

output "port" {
  value       = aws_db_instance.main.port
  description = "Port the RDS instance listens on."
}

output "security_group_id" {
  value       = aws_security_group.rds.id
  description = "Security group attached to the RDS instance."
}

output "master_secret_arn" {
  value       = aws_secretsmanager_secret.master.arn
  description = "ARN of the Secrets Manager secret holding master credentials."
}

output "app_secret_arn" {
  value       = aws_secretsmanager_secret.app.arn
  description = "ARN of the Secrets Manager secret holding application credentials."
}
