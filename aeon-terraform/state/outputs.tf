output "state_bucket_name" {
  value       = aws_s3_bucket.state.id
  description = "The S3 bucket name to be used in your backend.tf"
}

output "lock_table_name" {
  value       = aws_dynamodb_table.lock.name
  description = "The DynamoDB table name to be used in your backend.tf"
}

output "region" {
  value       = var.aws_region
}

output "summary" {
  value = <<EOT
Bootstrap Complete! 
Update your backend.tf with the following:
bucket         = "${aws_s3_bucket.state.id}"
dynamodb_table = "${aws_dynamodb_table.lock.name}"
region         = "${var.aws_region}"
EOT
}