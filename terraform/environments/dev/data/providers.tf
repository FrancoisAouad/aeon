# ------------------------------------------------------------------------------
# PROVIDERS
# ------------------------------------------------------------------------------

terraform {
  required_version = ">= 1.7.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  backend "s3" {
    region = "us-east-1"
    # bucket     = "<POPULATED_AFTER_STATE_BOOTSTRAP>"
    # key        = "data.tfstate"
    # encrypt    = true
    # kms_key_id = "<POPULATED_AFTER_STATE_BOOTSTRAP>"
    use_lockfile = true
  }
}

provider "aws" {
  region = "us-east-1"
  # assume_role {
  #   role_arn = "arn:aws:iam::ACCOUNT_ID:role/OrganizationAccountAccessRole"
  # }
}
