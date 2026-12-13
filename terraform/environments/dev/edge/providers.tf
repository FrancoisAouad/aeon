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
  }

  backend "s3" {
    region = "us-east-1"
    # bucket     = "<POPULATED_AFTER_STATE_BOOTSTRAP>"
    # key        = "edge.tfstate"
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

# CloudFront's ACM certificate and CLOUDFRONT-scoped WAF Web ACL must live in
# us-east-1 regardless of the environment's home region. Dev's home region is
# already us-east-1, but the alias is kept so other environments can reuse the
# same module unmodified.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
  # assume_role {
  #   role_arn = "arn:aws:iam::ACCOUNT_ID:role/OrganizationAccountAccessRole"
  # }
}
