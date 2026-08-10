terraform {
  required_version = ">= 1.7.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

module "shared" {
  source       = "../shared"
  env          = var.env
  project_name = var.project_name
}

resource "aws_s3_bucket" "state" {
  bucket = "${module.shared.global_prefix}-tfstate-${var.account_id}"

  lifecycle {
    prevent_destroy = true
  }

  tags = merge(module.shared.common_tags, {
    Name = "${module.shared.global_prefix}-tfstate"
  })
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "state" {
  bucket = aws_s3_bucket.state.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}

resource "aws_s3_bucket_public_access_block" "state" {
  bucket                  = aws_s3_bucket.state.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# DynamoDB Table for State Locking
resource "aws_dynamodb_table" "lock" {
  name         = "${module.shared.global_prefix}-tflocks"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "LockID"

  attribute {
    name = "LockID"
    type = "S"
  }

  tags = merge(module.shared.common_tags, {
    Name = "${module.shared.global_prefix}-tflocks"
  })
}