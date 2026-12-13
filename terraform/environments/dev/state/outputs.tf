# ------------------------------------------------------------------------------
# OUTPUTS — Consumed by downstream layers for backend configuration
# ------------------------------------------------------------------------------

output "state_bucket_name" {
  value = aws_s3_bucket.state.bucket
}

output "state_bucket_arn" {
  value = aws_s3_bucket.state.arn
}

output "kms_key_arn" {
  value = aws_kms_key.state.arn
}

output "kms_key_alias" {
  value = aws_kms_alias.state.name
}
