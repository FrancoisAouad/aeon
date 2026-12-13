# ------------------------------------------------------------------------------
# S3 — Audit Bucket (receives access logs from the state bucket)
# ------------------------------------------------------------------------------

resource "aws_s3_bucket" "audit" {
  bucket = module.shared.audit_bucket_name
  tags   = module.shared.common_tags
}

resource "aws_s3_bucket_ownership_controls" "audit" {
  bucket = aws_s3_bucket.audit.id
  rule {
    object_ownership = "BucketOwnerPreferred"
  }
}

resource "aws_s3_bucket_acl" "audit" {
  depends_on = [aws_s3_bucket_ownership_controls.audit]
  bucket     = aws_s3_bucket.audit.id
  acl        = "log-delivery-write"
}

resource "aws_s3_bucket_public_access_block" "audit" {
  bucket                  = aws_s3_bucket.audit.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
