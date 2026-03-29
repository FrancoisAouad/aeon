variable "aws_region" {
  description = "AWS region for the bootstrap resources"
  type        = string
  default     = "us-east-1"
}

variable "env" {
  description = "Environment name for bootstrap (usually 'meta' or 'bootstrap')"
  type        = string
  default     = "dev"
}

variable "project_name" {
  description = "Project name for tagging and naming"
  type        = string
  default     = "aeon"
}

variable "account_id" {
  description = "The AWS Account ID to ensure S3 bucket uniqueness"
  type        = string
}