# ------------------------------------------------------------------------------
# KMS — Customer Managed Key for State Bucket Encryption
# ------------------------------------------------------------------------------

resource "aws_kms_key" "state" {
  description             = "KMS key for Terraform state bucket encryption"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags                    = module.shared.common_tags
}

resource "aws_kms_alias" "state" {
  name          = "alias/${module.shared.global_prefix}-tfstate-key"
  target_key_id = aws_kms_key.state.key_id
}
